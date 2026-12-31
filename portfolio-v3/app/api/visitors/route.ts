import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import {
  getPortfolioKv,
  type CloudflareKvNamespace,
} from "@/app/api/_lib/cloudflareKv";

interface VisitorRecord {
  count: number;
  updatedAt: string;
}

const KV_KEY = "mtos:visitors:v1";
const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "visitors.json");
const BOT_UA_RE =
  /bot|crawl|spider|slurp|mediapartners|facebookexternalhit|lighthouse|headlesschrome|preview/i;

let fileWriteQueue: Promise<void> = Promise.resolve();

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

async function readKvCount(kv: CloudflareKvNamespace): Promise<number> {
  const raw = await kv.get(KV_KEY, "text");
  if (!raw) return 0;
  try {
    const parsed = JSON.parse(raw) as Partial<VisitorRecord> | number | string | null;
    if (parsed && typeof parsed === "object" && "count" in parsed) {
      return parseCount(parsed.count);
    }
    return parseCount(parsed);
  } catch {
    return parseCount(raw);
  }
}

async function incrementKvCount(kv: CloudflareKvNamespace): Promise<number> {
  const nextCount = (await readKvCount(kv)) + 1;
  const record: VisitorRecord = {
    count: nextCount,
    updatedAt: new Date().toISOString(),
  };
  await kv.put(KV_KEY, JSON.stringify(record));
  return nextCount;
}

export async function GET() {
  try {
    const kv = await getPortfolioKv();
    const count = kv ? await readKvCount(kv) : await readLocalCount();
    const storage = kv ? ("cloudflare-kv" as const) : ("file" as const);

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
    const kv = await getPortfolioKv();
    const storage = kv ? ("cloudflare-kv" as const) : ("file" as const);

    if (isBot) {
      const count = kv ? await readKvCount(kv) : await readLocalCount();
      return NextResponse.json(
        { count, storage, incremented: false },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const count = kv ? await incrementKvCount(kv) : await incrementLocalCount();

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
