import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

interface HighScoreRecord {
  bestTimeMs: number;
  achievedAt: string;
}

const MIN_TIME_MS = 500;
const MAX_TIME_MS = 86_400_000;
const REDIS_KEY = "mtos:destruction-highscore:v1";
const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "destruction-highscore.json");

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

function parseRecord(raw: unknown): HighScoreRecord | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Partial<HighScoreRecord>;
  if (
    typeof r.bestTimeMs === "number" &&
    Number.isInteger(r.bestTimeMs) &&
    r.bestTimeMs >= MIN_TIME_MS &&
    r.bestTimeMs <= MAX_TIME_MS &&
    typeof r.achievedAt === "string"
  ) {
    return { bestTimeMs: r.bestTimeMs, achievedAt: r.achievedAt };
  }
  return null;
}

async function readLocalRecord(): Promise<HighScoreRecord | null> {
  try {
    const raw = await readFile(DATA_FILE, "utf8");
    return parseRecord(JSON.parse(raw));
  } catch (err) {
    const code = (err as NodeJS.ErrnoException | undefined)?.code;
    if (code === "ENOENT") return null;
    throw err;
  }
}

async function saveLocalRecordIfFaster(
  timeMs: number
): Promise<{ record: HighScoreRecord; isNewGlobalBest: boolean }> {
  let result: { record: HighScoreRecord; isNewGlobalBest: boolean } = {
    record: { bestTimeMs: timeMs, achievedAt: new Date().toISOString() },
    isNewGlobalBest: true,
  };

  const nextWrite = fileWriteQueue.then(async () => {
    const existing = await readLocalRecord();
    if (existing !== null && timeMs >= existing.bestTimeMs) {
      result = { record: existing, isNewGlobalBest: false };
      return;
    }
    const updated: HighScoreRecord = {
      bestTimeMs: timeMs,
      achievedAt: new Date().toISOString(),
    };
    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(DATA_FILE, JSON.stringify(updated, null, 2), "utf8");
    result = { record: updated, isNewGlobalBest: true };
  });

  fileWriteQueue = nextWrite.catch(() => {});
  await nextWrite;
  return result;
}

async function readRedisRecord(
  url: string,
  token: string
): Promise<HighScoreRecord | null> {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(["GET", REDIS_KEY]),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Redis read failed (${res.status})`);
  }

  const payload = (await res.json()) as { result?: unknown };
  if (typeof payload.result !== "string") return null;
  try {
    return parseRecord(JSON.parse(payload.result));
  } catch {
    return null;
  }
}

async function saveRedisRecordIfFaster(
  url: string,
  token: string,
  timeMs: number
): Promise<{ record: HighScoreRecord; isNewGlobalBest: boolean }> {
  const existing = await readRedisRecord(url, token);
  if (existing !== null && timeMs >= existing.bestTimeMs) {
    return { record: existing, isNewGlobalBest: false };
  }

  const updated: HighScoreRecord = {
    bestTimeMs: timeMs,
    achievedAt: new Date().toISOString(),
  };

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(["SET", REDIS_KEY, JSON.stringify(updated)]),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Redis write failed (${res.status})`);
  }

  return { record: updated, isNewGlobalBest: true };
}

export async function GET() {
  try {
    const redis = getRedisConfig();
    const record = redis
      ? await readRedisRecord(redis.url, redis.token)
      : await readLocalRecord();
    const storage = redis ? ("redis" as const) : ("file" as const);

    return NextResponse.json(
      {
        bestTimeMs: record ? record.bestTimeMs : null,
        achievedAt: record ? record.achievedAt : null,
        storage,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to load high score right now." },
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

  const rawTimeMs = body.timeMs;
  if (
    typeof rawTimeMs !== "number" ||
    !Number.isInteger(rawTimeMs) ||
    rawTimeMs < MIN_TIME_MS ||
    rawTimeMs > MAX_TIME_MS
  ) {
    return NextResponse.json(
      { error: "Invalid completion time." },
      { status: 400 }
    );
  }

  try {
    const redis = getRedisConfig();
    const { record, isNewGlobalBest } = redis
      ? await saveRedisRecordIfFaster(redis.url, redis.token, rawTimeMs)
      : await saveLocalRecordIfFaster(rawTimeMs);

    return NextResponse.json(
      {
        bestTimeMs: record.bestTimeMs,
        achievedAt: record.achievedAt,
        isNewGlobalBest,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to save high score right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
