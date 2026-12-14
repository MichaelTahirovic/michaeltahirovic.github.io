import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export interface ReviewItem {
  id: string;
  name: string;
  rating: 5;
  message: string;
  avatarDataUrl: string | null;
  avatarColor: string;
  createdAt: string;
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
const REDIS_LIST_KEY = "mtos:reviews:v1";
const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "reviews.json");
const DATA_URL_RE = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;

let fileWriteQueue: Promise<void> = Promise.resolve();

function getRedisConfig(): { url: string; token: string } | null {
  const url = (
    process.env.UPSTASH_REDIS_REST_URL ??
    process.env.KV_REST_API_URL ??
    ""
  )
    .trim()
    .replace(/\/+$/, "");
  const token = (
    process.env.UPSTASH_REDIS_REST_TOKEN ??
    process.env.KV_REST_API_TOKEN ??
    ""
  ).trim();

  if (!url || !token) return null;
  return { url, token };
}

function pickRandomColor(preferred?: unknown): string {
  if (
    typeof preferred === "string" &&
    (AVATAR_COLORS as readonly string[]).includes(preferred)
  ) {
    return preferred;
  }
  return AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
}

function parseReviewList(raw: unknown): ReviewItem[] {
  if (!Array.isArray(raw)) return [];
  const valid: ReviewItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const r = item as Partial<ReviewItem>;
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
        avatarDataUrl: typeof r.avatarDataUrl === "string" ? r.avatarDataUrl : null,
        avatarColor:
          typeof r.avatarColor === "string" && r.avatarColor
            ? r.avatarColor
            : AVATAR_COLORS[0],
        createdAt: r.createdAt,
      });
    }
  }
  return valid;
}

async function readLocalReviews(): Promise<ReviewItem[]> {
  try {
    const raw = await readFile(DATA_FILE, "utf8");
    return parseReviewList(JSON.parse(raw)).slice(0, MAX_REVIEWS);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException | undefined)?.code;
    if (code === "ENOENT") return [];
    throw err;
  }
}

async function appendLocalReview(review: ReviewItem): Promise<void> {
  const nextWrite = fileWriteQueue.then(async () => {
    const existing = await readLocalReviews();
    const updated = [review, ...existing].slice(0, MAX_REVIEWS);
    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(DATA_FILE, JSON.stringify(updated, null, 2), "utf8");
  });
  fileWriteQueue = nextWrite.catch(() => {});
  await nextWrite;
}

async function readRedisReviews(url: string, token: string): Promise<ReviewItem[]> {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(["LRANGE", REDIS_LIST_KEY, 0, MAX_REVIEWS - 1]),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Redis read failed (${res.status})`);
  }

  const payload = (await res.json()) as { result?: unknown };
  const rows = Array.isArray(payload.result) ? payload.result : [];
  const parsed = rows
    .map((entry) => {
      if (typeof entry !== "string") return null;
      try {
        return JSON.parse(entry) as unknown;
      } catch {
        return null;
      }
    })
    .filter(Boolean);

  return parseReviewList(parsed);
}

async function appendRedisReview(
  url: string,
  token: string,
  review: ReviewItem
): Promise<void> {
  const res = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      ["LPUSH", REDIS_LIST_KEY, JSON.stringify(review)],
      ["LTRIM", REDIS_LIST_KEY, 0, MAX_REVIEWS - 1],
    ]),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Redis write failed (${res.status})`);
  }
}

export async function GET() {
  try {
    const redis = getRedisConfig();
    if (redis) {
      const reviews = await readRedisReviews(redis.url, redis.token);
      return NextResponse.json(
        { reviews, storage: "redis" as const },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const reviews = await readLocalReviews();
    return NextResponse.json(
      { reviews, storage: "file" as const },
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
  let body: Record<string, unknown>;
  try {
    const json = (await request.json()) as unknown;
    if (!json || typeof json !== "object" || Array.isArray(json)) {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }
    body = json as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (name.length < 1 || name.length > MAX_NAME_LEN) {
    return NextResponse.json(
      { error: `Please enter a name between 1 and ${MAX_NAME_LEN} characters.` },
      { status: 400 }
    );
  }

  if (message.length < 1 || message.length > MAX_MESSAGE_LEN) {
    return NextResponse.json(
      { error: `Please enter a review between 1 and ${MAX_MESSAGE_LEN} characters.` },
      { status: 400 }
    );
  }

  let avatarDataUrl: string | null = null;
  if (typeof body.avatarDataUrl === "string" && body.avatarDataUrl.trim().length > 0) {
    const candidate = body.avatarDataUrl.trim();
    if (candidate.length > MAX_AVATAR_DATA_URL_LEN || !DATA_URL_RE.test(candidate)) {
      return NextResponse.json(
        { error: "Uploaded avatar image is invalid or too large." },
        { status: 400 }
      );
    }
    avatarDataUrl = candidate;
  }

  const review: ReviewItem = {
    id: crypto.randomUUID(),
    name,
    // Reviews are always 5 stars regardless of submitted rating
    rating: 5,
    message,
    avatarDataUrl,
    avatarColor: pickRandomColor(body.avatarColor),
    createdAt: new Date().toISOString(),
  };

  try {
    const redis = getRedisConfig();
    if (redis) {
      await appendRedisReview(redis.url, redis.token, review);
    } else {
      await appendLocalReview(review);
    }

    return NextResponse.json(
      { review },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not save your review. Please try again." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
