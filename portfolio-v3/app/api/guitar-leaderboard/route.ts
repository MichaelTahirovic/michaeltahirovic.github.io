import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export type GuitarLeaderboardSongId =
  | "cocktail-jazz"
  | "game-8-bit"
  | "hampsterdance";

export interface LeaderboardEntry {
  id: string;
  name: string;
  songId: GuitarLeaderboardSongId;
  score: number;
  accuracy: number;
  maxStreak: number;
  grade: "S" | "A" | "B" | "C" | "D";
  createdAt: string;
}

const VALID_SONG_IDS = new Set<GuitarLeaderboardSongId>([
  "cocktail-jazz",
  "game-8-bit",
  "hampsterdance",
]);

const MAX_ENTRIES = 250;
const MAX_NAME_LEN = 24;
const MAX_SCORE = 5_000_000;
const MAX_STREAK = 5_000;
const REDIS_LIST_KEY = "mtos:guitar-leaderboard:v1";
const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "guitar-leaderboard.json");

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

function computeGrade(accuracy: number): "S" | "A" | "B" | "C" | "D" {
  if (accuracy >= 95) return "S";
  if (accuracy >= 85) return "A";
  if (accuracy >= 72) return "B";
  if (accuracy >= 55) return "C";
  return "D";
}

function sortEntries(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries].sort(
    (a, b) =>
      b.score - a.score ||
      b.accuracy - a.accuracy ||
      b.maxStreak - a.maxStreak ||
      a.createdAt.localeCompare(b.createdAt)
  );
}

function parseEntryList(raw: unknown): LeaderboardEntry[] {
  if (!Array.isArray(raw)) return [];
  const valid: LeaderboardEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const e = item as Partial<LeaderboardEntry>;
    if (
      typeof e.id === "string" &&
      typeof e.name === "string" &&
      typeof e.songId === "string" &&
      VALID_SONG_IDS.has(e.songId as GuitarLeaderboardSongId) &&
      typeof e.score === "number" &&
      Number.isFinite(e.score) &&
      typeof e.accuracy === "number" &&
      Number.isFinite(e.accuracy) &&
      typeof e.maxStreak === "number" &&
      Number.isFinite(e.maxStreak) &&
      typeof e.createdAt === "string"
    ) {
      const accuracy = Math.min(100, Math.max(0, Math.round(e.accuracy * 10) / 10));
      valid.push({
        id: e.id,
        name: e.name.slice(0, MAX_NAME_LEN),
        songId: e.songId as GuitarLeaderboardSongId,
        score: Math.min(MAX_SCORE, Math.max(0, Math.round(e.score))),
        accuracy,
        maxStreak: Math.min(MAX_STREAK, Math.max(0, Math.round(e.maxStreak))),
        grade: computeGrade(accuracy),
        createdAt: e.createdAt,
      });
    }
  }
  return sortEntries(valid).slice(0, MAX_ENTRIES);
}

async function readLocalEntries(): Promise<LeaderboardEntry[]> {
  try {
    const raw = await readFile(DATA_FILE, "utf8");
    return parseEntryList(JSON.parse(raw));
  } catch (err) {
    const code = (err as NodeJS.ErrnoException | undefined)?.code;
    if (code === "ENOENT") return [];
    throw err;
  }
}

async function appendLocalEntry(
  entry: LeaderboardEntry
): Promise<LeaderboardEntry[]> {
  let updated: LeaderboardEntry[] = [];
  const nextWrite = fileWriteQueue.then(async () => {
    const existing = await readLocalEntries();
    updated = sortEntries([entry, ...existing]).slice(0, MAX_ENTRIES);
    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(DATA_FILE, JSON.stringify(updated, null, 2), "utf8");
  });
  fileWriteQueue = nextWrite.catch(() => {});
  await nextWrite;
  return updated;
}

async function readRedisEntries(
  url: string,
  token: string
): Promise<LeaderboardEntry[]> {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(["LRANGE", REDIS_LIST_KEY, 0, MAX_ENTRIES - 1]),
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

  return parseEntryList(parsed);
}

async function appendRedisEntry(
  url: string,
  token: string,
  entry: LeaderboardEntry
): Promise<LeaderboardEntry[]> {
  const res = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      ["LPUSH", REDIS_LIST_KEY, JSON.stringify(entry)],
      ["LTRIM", REDIS_LIST_KEY, 0, MAX_ENTRIES - 1],
    ]),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Redis write failed (${res.status})`);
  }

  return readRedisEntries(url, token);
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const songFilter = searchParams.get("songId");

    const redis = getRedisConfig();
    const allEntries = redis
      ? await readRedisEntries(redis.url, redis.token)
      : await readLocalEntries();
    const storage = redis ? ("redis" as const) : ("file" as const);

    const entries =
      songFilter && VALID_SONG_IDS.has(songFilter as GuitarLeaderboardSongId)
        ? allEntries.filter((entry) => entry.songId === songFilter)
        : allEntries;

    return NextResponse.json(
      { entries, storage },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to load leaderboard right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    const json = (await request.json()) as unknown;
    if (!json || typeof json !== "object" || Array.isArray(json)) {
      return NextResponse.json(
        { error: "Invalid request payload." },
        { status: 400 }
      );
    }
    body = json as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const songId = typeof body.songId === "string" ? body.songId : "";
  const rawScore = body.score;
  const rawAccuracy = body.accuracy;
  const rawMaxStreak = body.maxStreak;

  if (name.length < 1 || name.length > MAX_NAME_LEN) {
    return NextResponse.json(
      { error: `Please enter a name between 1 and ${MAX_NAME_LEN} characters.` },
      { status: 400 }
    );
  }

  if (!VALID_SONG_IDS.has(songId as GuitarLeaderboardSongId)) {
    return NextResponse.json({ error: "Invalid song selected." }, { status: 400 });
  }

  if (
    typeof rawScore !== "number" ||
    !Number.isInteger(rawScore) ||
    rawScore < 0 ||
    rawScore > MAX_SCORE
  ) {
    return NextResponse.json({ error: "Invalid score." }, { status: 400 });
  }

  if (
    typeof rawAccuracy !== "number" ||
    !Number.isFinite(rawAccuracy) ||
    rawAccuracy < 0 ||
    rawAccuracy > 100
  ) {
    return NextResponse.json({ error: "Invalid accuracy." }, { status: 400 });
  }

  if (
    typeof rawMaxStreak !== "number" ||
    !Number.isInteger(rawMaxStreak) ||
    rawMaxStreak < 0 ||
    rawMaxStreak > MAX_STREAK
  ) {
    return NextResponse.json({ error: "Invalid max streak." }, { status: 400 });
  }

  const accuracy = Math.round(rawAccuracy * 10) / 10;
  const entry: LeaderboardEntry = {
    id: crypto.randomUUID(),
    name,
    songId: songId as GuitarLeaderboardSongId,
    score: rawScore,
    accuracy,
    maxStreak: rawMaxStreak,
    grade: computeGrade(accuracy),
    createdAt: new Date().toISOString(),
  };

  try {
    const redis = getRedisConfig();
    const entries = redis
      ? await appendRedisEntry(redis.url, redis.token, entry)
      : await appendLocalEntry(entry);

    return NextResponse.json(
      { entry, entries },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not save your score right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
