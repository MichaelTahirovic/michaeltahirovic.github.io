import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

interface VisitorRecord {
  count: number;
  updatedAt: string;
}

const REDIS_KEY = "mtos:visitors:v1";
const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "visitors.json");
const BOT_UA_RE =
  /bot|crawl|spider|slurp|mediapartners|facebookexternalhit|lighthouse|headlesschrome|preview/i;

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

function parseCount(raw: unknown): number {
  if (typeof raw === "number" && Number.isFinite(raw) && raw >= 0) {
    return Math.floor(raw);
  }
  if (typeof raw === "string") {
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 0) {
      return Math.floor(parsed);
    }
  }
  return 0;
}

async function readLocalCount(): Promise<number> {
  try {
    const raw = await readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<VisitorRecord> | null;
    return parseCount(parsed?.count);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException | undefined)?.code;
    if (code === "ENOENT") return 0;
    return 0;
  }
}

async function incrementLocalCount(): Promise<number> {
  let nextCount = 0;

  const nextWrite = fileWriteQueue.then(async () => {
    const current = await readLocalCount();
    nextCount = current + 1;
    const record: VisitorRecord = {
      count: nextCount,
      updatedAt: new Date().toISOString(),
    };
    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(DATA_FILE, JSON.stringify(record, null, 2), "utf8");
  });

  fileWriteQueue = nextWrite.catch(() => {});
  await nextWrite;
  return nextCount;
}

async function readRedisCount(url: string, token: string): Promise<number> {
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
  return parseCount(payload.result);
}

async function incrementRedisCount(url: string, token: string): Promise<number> {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(["INCR", REDIS_KEY]),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Redis increment failed (${res.status})`);
  }

  const payload = (await res.json()) as { result?: unknown };
  return parseCount(payload.result);
}

export async function GET() {
  try {
    const redis = getRedisConfig();
    const count = redis
      ? await readRedisCount(redis.url, redis.token)
      : await readLocalCount();
    const storage = redis ? ("redis" as const) : ("file" as const);

    return NextResponse.json(
      { count, storage },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to load visitor count right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function POST(request: Request) {
  try {
    const userAgent = request.headers.get("user-agent") ?? "";
    const isBot = BOT_UA_RE.test(userAgent);
    const redis = getRedisConfig();
    const storage = redis ? ("redis" as const) : ("file" as const);

    if (isBot) {
      const count = redis
        ? await readRedisCount(redis.url, redis.token)
        : await readLocalCount();
      return NextResponse.json(
        { count, storage, incremented: false },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const count = redis
      ? await incrementRedisCount(redis.url, redis.token)
      : await incrementLocalCount();

    return NextResponse.json(
      { count, storage, incremented: true },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to record visit right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
