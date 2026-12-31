import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import {
  getPortfolioKv,
  type CloudflareKvNamespace,
} from "@/app/api/_lib/cloudflareKv";

export interface ReviewItem {
  id: string;
  name: string;
  rating: 5;
  message: string;
  avatarDataUrl: string | null;
  avatarColor: string;
  createdAt: string;
  updatedAt?: string;
}

interface StoredReviewItem extends ReviewItem {
  editToken: string | null;
}

interface ReviewAuthCredentials {
  id: string;
  editToken: string;
}

const AVATAR_COLORS = [
  "#0054e3",
  "#dc2626",
  "#059669",
  "#7c3aed",
  "#d97706",
  "#db2777",
  "#0891b2",
  "#4f46e5",
  "#ea580c",
  "#0d9488",
] as const;

const MAX_REVIEWS = 200;
const MAX_NAME_LEN = 60;
const MAX_MESSAGE_LEN = 600;
const MAX_AVATAR_DATA_URL_LEN = 80_000;
const KV_KEY = "mtos:reviews:v1";
const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "reviews.json");
const DATA_URL_RE = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const AUTH_COOKIE_NAME = "mtos_review_auth";
const AUTH_HEADER_NAME = "x-review-auth";
const AUTH_COOKIE_MAX_AGE = 60 * 60 * 24 * 365 * 10; // 10 years

let fileWriteQueue: Promise<void> = Promise.resolve();

function pickRandomColor(preferred?: unknown, fallback?: string): string {
  if (
    typeof preferred === "string" &&
    (AVATAR_COLORS as readonly string[]).includes(preferred)
  ) {
    return preferred;
  }
  if (fallback && (AVATAR_COLORS as readonly string[]).includes(fallback)) {
    return fallback;
  }
  return AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
}

function toPublicReview(item: StoredReviewItem): ReviewItem {
  const pub: ReviewItem = {
    id: item.id,
    name: item.name,
    rating: 5,
    message: item.message,
    avatarDataUrl: item.avatarDataUrl,
    avatarColor: item.avatarColor,
    createdAt: item.createdAt,
  };
  if (item.updatedAt) {
    pub.updatedAt = item.updatedAt;
  }
  return pub;
}

function parseStoredReviewList(raw: unknown): StoredReviewItem[] {
  if (!Array.isArray(raw)) return [];
  const valid: StoredReviewItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const r = item as Partial<StoredReviewItem>;
    if (
      typeof r.id === "string" &&
      typeof r.name === "string" &&
      typeof r.message === "string" &&
      typeof r.createdAt === "string"
    ) {
      valid.push({
        id: r.id,
        name: r.name,
        rating: 5,
        message: r.message,
        avatarDataUrl:
          typeof r.avatarDataUrl === "string" ? r.avatarDataUrl : null,
        avatarColor:
          typeof r.avatarColor === "string" && r.avatarColor
            ? r.avatarColor
            : AVATAR_COLORS[0],
        createdAt: r.createdAt,
        updatedAt: typeof r.updatedAt === "string" ? r.updatedAt : undefined,
        editToken:
          typeof r.editToken === "string" && r.editToken.length > 0
            ? r.editToken
            : null,
      });
    }
  }
  return valid;
}

function tokensEqual(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function parseTokenPair(
  raw: string | null | undefined
): ReviewAuthCredentials | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const sep = trimmed.indexOf(":");
  if (sep <= 0 || sep >= trimmed.length - 1) return null;
  const id = trimmed.slice(0, sep).trim();
  const editToken = trimmed.slice(sep + 1).trim();
  if (!id || !editToken || id.length > 128 || editToken.length > 128) {
    return null;
  }
  return { id, editToken };
}

function readCookieValue(
  cookieHeader: string | null,
  name: string
): string | null {
  if (!cookieHeader) return null;
  const prefix = `${name}=`;
  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      const encoded = trimmed.slice(prefix.length);
      try {
        return decodeURIComponent(encoded);
      } catch {
        return encoded;
      }
    }
  }
  return null;
}

function getAuthCandidates(
  request: Request,
  body?: Record<string, unknown>
): ReviewAuthCredentials[] {
  const candidates: ReviewAuthCredentials[] = [];
  const seen = new Set<string>();

  const pushCandidate = (cred: ReviewAuthCredentials | null) => {
    if (!cred) return;
    const key = `${cred.id}:${cred.editToken}`;
    if (seen.has(key)) return;
    seen.add(key);
    candidates.push(cred);
  };

  pushCandidate(
    parseTokenPair(
      readCookieValue(request.headers.get("cookie"), AUTH_COOKIE_NAME)
    )
  );
  pushCandidate(parseTokenPair(request.headers.get(AUTH_HEADER_NAME)));

  if (
    body &&
    typeof body.id === "string" &&
    typeof body.editToken === "string"
  ) {
    pushCandidate(parseTokenPair(`${body.id}:${body.editToken}`));
  }

  return candidates;
}

function findOwnedReview(
  reviews: StoredReviewItem[],
  candidates: ReviewAuthCredentials[]
): { index: number; review: StoredReviewItem } | null {
  for (const cred of candidates) {
    const index = reviews.findIndex((r) => r.id === cred.id);
    if (index === -1) continue;
    const review = reviews[index];
    if (review.editToken && tokensEqual(review.editToken, cred.editToken)) {
      return { index, review };
    }
  }
  return null;
}

function isHttpsRequest(request: Request): boolean {
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedProto) {
    return forwardedProto.split(",")[0].trim().toLowerCase() === "https";
  }
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return false;
  }
}

function attachAuthCookie(
  response: NextResponse,
  request: Request,
  id: string,
  editToken: string
): void {
  response.cookies.set(AUTH_COOKIE_NAME, `${id}:${editToken}`, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: AUTH_COOKIE_MAX_AGE,
    secure: isHttpsRequest(request),
  });
}

function validateReviewPayload(
  body: Record<string, unknown>,
  existingColor?: string
):
  | {
      ok: true;
      name: string;
      message: string;
      avatarDataUrl: string | null;
      avatarColor: string;
    }
  | { ok: false; error: string } {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (name.length < 1 || name.length > MAX_NAME_LEN) {
    return {
      ok: false,
      error: `Please enter a name between 1 and ${MAX_NAME_LEN} characters.`,
    };
  }

  if (message.length < 1 || message.length > MAX_MESSAGE_LEN) {
    return {
      ok: false,
      error: `Please enter a review between 1 and ${MAX_MESSAGE_LEN} characters.`,
    };
  }

  let avatarDataUrl: string | null = null;
  if (
    typeof body.avatarDataUrl === "string" &&
    body.avatarDataUrl.trim().length > 0
  ) {
    const candidate = body.avatarDataUrl.trim();
    if (
      candidate.length > MAX_AVATAR_DATA_URL_LEN ||
      !DATA_URL_RE.test(candidate)
    ) {
      return {
        ok: false,
        error: "Uploaded avatar image is invalid or too large.",
      };
    }
    avatarDataUrl = candidate;
  }

  return {
    ok: true,
    name,
    message,
    avatarDataUrl,
    avatarColor: pickRandomColor(body.avatarColor, existingColor),
  };
}

async function readLocalReviews(): Promise<StoredReviewItem[]> {
  try {
    const raw = await readFile(DATA_FILE, "utf8");
    return parseStoredReviewList(JSON.parse(raw)).slice(0, MAX_REVIEWS);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException | undefined)?.code;
    if (code === "ENOENT") return [];
    throw err;
  }
}

async function writeLocalReviews(reviews: StoredReviewItem[]): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(
    DATA_FILE,
    JSON.stringify(reviews.slice(0, MAX_REVIEWS), null, 2),
    "utf8"
  );
}

async function mutateLocalReviews<T>(
  mutator: (existing: StoredReviewItem[]) => {
    updated: StoredReviewItem[] | null;
    result: T;
  }
): Promise<T> {
  let out!: T;
  const nextWrite = fileWriteQueue.then(async () => {
    const existing = await readLocalReviews();
    const { updated, result } = mutator(existing);
    if (updated !== null) {
      await writeLocalReviews(updated);
    }
    out = result;
  });
  fileWriteQueue = nextWrite.catch(() => {});
  await nextWrite;
  return out;
}

async function readKvReviews(
  kv: CloudflareKvNamespace
): Promise<StoredReviewItem[]> {
  const raw = await kv.get(KV_KEY, "text");
  if (!raw) return [];
  try {
    return parseStoredReviewList(JSON.parse(raw)).slice(0, MAX_REVIEWS);
  } catch {
    return [];
  }
}

async function writeKvReviews(
  kv: CloudflareKvNamespace,
  reviews: StoredReviewItem[]
): Promise<void> {
  await kv.put(KV_KEY, JSON.stringify(reviews.slice(0, MAX_REVIEWS)));
}

async function parseJsonObject(
  request: Request
): Promise<Record<string, unknown> | null> {
  try {
    const json = (await request.json()) as unknown;
    if (!json || typeof json !== "object" || Array.isArray(json)) {
      return null;
    }
    return json as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  try {
    const kv = await getPortfolioKv();
    const stored = kv ? await readKvReviews(kv) : await readLocalReviews();
    const storage = kv ? ("cloudflare-kv" as const) : ("file" as const);
    const owned = findOwnedReview(stored, getAuthCandidates(request));

    return NextResponse.json(
      {
        reviews: stored.map(toPublicReview),
        ownReviewId: owned?.review.id ?? null,
        storage,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to load reviews right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function POST(request: Request) {
  const body = await parseJsonObject(request);
  if (!body) {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const validated = validateReviewPayload(body);
  if (!validated.ok) {
    return NextResponse.json(
      { error: validated.error },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const candidates = getAuthCandidates(request, body);
  const newReview: StoredReviewItem = {
    id: crypto.randomUUID(),
    name: validated.name,
    // Reviews are always 5 stars regardless of submitted rating
    rating: 5,
    message: validated.message,
    avatarDataUrl: validated.avatarDataUrl,
    avatarColor: validated.avatarColor,
    createdAt: new Date().toISOString(),
    editToken: crypto.randomUUID(),
  };

  try {
    const kv = await getPortfolioKv();
    let conflictId: string | null = null;

    if (kv) {
      const existing = await readKvReviews(kv);
      const owned = findOwnedReview(existing, candidates);
      if (owned) {
        conflictId = owned.review.id;
      } else {
        await writeKvReviews(kv, [newReview, ...existing]);
      }
    } else {
      conflictId = await mutateLocalReviews<string | null>((existing) => {
        const owned = findOwnedReview(existing, candidates);
        if (owned) {
          return { updated: null, result: owned.review.id };
        }
        return { updated: [newReview, ...existing], result: null };
      });
    }

    if (conflictId) {
      return NextResponse.json(
        {
          error:
            "You have already posted a review. You can edit your existing review instead.",
          ownReviewId: conflictId,
        },
        { status: 409, headers: { "Cache-Control": "no-store" } }
      );
    }

    const response = NextResponse.json(
      {
        review: toPublicReview(newReview),
        ownReviewId: newReview.id,
        editToken: newReview.editToken,
      },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
    attachAuthCookie(response, request, newReview.id, newReview.editToken!);
    return response;
  } catch {
    return NextResponse.json(
      { error: "Could not save your review. Please try again." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function PUT(request: Request) {
  const body = await parseJsonObject(request);
  if (!body) {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const candidates = getAuthCandidates(request, body);
  if (candidates.length === 0) {
    return NextResponse.json(
      { error: "You don't have a review to edit." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const validated = validateReviewPayload(body);
  if (!validated.ok) {
    return NextResponse.json(
      { error: validated.error },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  type UpdateOutcome =
    | { status: 200; review: StoredReviewItem }
    | { status: 403 }
    | { status: 404 };

  const applyUpdate = (
    existing: StoredReviewItem[]
  ): { updated: StoredReviewItem[] | null; result: UpdateOutcome } => {
    const owned = findOwnedReview(existing, candidates);
    if (!owned) {
      const idExists = candidates.some((c) =>
        existing.some((r) => r.id === c.id)
      );
      return { updated: null, result: { status: idExists ? 403 : 404 } };
    }

    const color = pickRandomColor(body.avatarColor, owned.review.avatarColor);
    const updatedReview: StoredReviewItem = {
      ...owned.review,
      name: validated.name,
      rating: 5,
      message: validated.message,
      avatarDataUrl: validated.avatarDataUrl,
      avatarColor: color,
      updatedAt: new Date().toISOString(),
    };
    const nextList = existing.slice();
    nextList[owned.index] = updatedReview;
    return { updated: nextList, result: { status: 200, review: updatedReview } };
  };

  try {
    const kv = await getPortfolioKv();
    let outcome: UpdateOutcome;

    if (kv) {
      const existing = await readKvReviews(kv);
      const { updated, result } = applyUpdate(existing);
      if (updated !== null) {
        await writeKvReviews(kv, updated);
      }
      outcome = result;
    } else {
      outcome = await mutateLocalReviews(applyUpdate);
    }

    if (outcome.status === 404) {
      return NextResponse.json(
        { error: "Your review could not be found." },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (outcome.status === 403) {
      return NextResponse.json(
        { error: "You do not have permission to edit this review." },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }

    const response = NextResponse.json(
      {
        review: toPublicReview(outcome.review),
        ownReviewId: outcome.review.id,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
    if (outcome.review.editToken) {
      attachAuthCookie(
        response,
        request,
        outcome.review.id,
        outcome.review.editToken
      );
    }
    return response;
  } catch {
    return NextResponse.json(
      { error: "Could not update your review. Please try again." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export const PATCH = PUT;
