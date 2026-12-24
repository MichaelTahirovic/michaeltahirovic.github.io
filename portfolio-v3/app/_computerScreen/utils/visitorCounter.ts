"use client";

import { apiUrl } from "./apiBase";

const SESSION_TS_KEY = "mtos_visit_session_ts_v1";
const SESSION_COUNT_KEY = "mtos_visit_count_cache_v1";
const SESSION_TTL_MS = 4 * 60 * 60 * 1000;

let cachedCount: number | null = null;
let inFlightPromise: Promise<number | null> | null = null;

function hasActiveSession(now: number): boolean {
  try {
    const raw = window.sessionStorage.getItem(SESSION_TS_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    return Number.isFinite(ts) && ts > 0 && now - ts < SESSION_TTL_MS;
  } catch {
    return false;
  }
}

function readCachedSessionCount(): number | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_COUNT_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    if (Number.isInteger(parsed) && parsed >= 0) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function saveSessionState(
  now: number,
  count: number,
  updateTimestamp: boolean
): void {
  try {
    if (updateTimestamp) {
      window.sessionStorage.setItem(SESSION_TS_KEY, String(now));
    }
    window.sessionStorage.setItem(SESSION_COUNT_KEY, String(count));
  } catch {
    // Ignore storage errors (e.g. restricted private browsing)
  }
}

export function recordAndFetchVisitorCount(): Promise<number | null> {
  if (cachedCount !== null) {
    return Promise.resolve(cachedCount);
  }
  if (inFlightPromise) {
    return inFlightPromise;
  }

  inFlightPromise = (async () => {
    const now = Date.now();
    const alreadyCounted = hasActiveSession(now);

    try {
      const res = await fetch(apiUrl("/api/visitors"), {
        method: alreadyCounted ? "GET" : "POST",
        cache: "no-store",
      });
      if (!res.ok) {
        inFlightPromise = null;
        return readCachedSessionCount();
      }
      const data = (await res.json()) as { count?: unknown };
      if (
        typeof data.count === "number" &&
        Number.isInteger(data.count) &&
        data.count >= 0
      ) {
        cachedCount = data.count;
        saveSessionState(Date.now(), data.count, !alreadyCounted);
        return data.count;
      }
      inFlightPromise = null;
      return readCachedSessionCount();
    } catch {
      inFlightPromise = null;
      return readCachedSessionCount();
    }
  })();

  return inFlightPromise;
}

export function formatVisitorCount(count: number | null): string {
  if (count === null || !Number.isFinite(count) || count < 0) {
    return "-------";
  }
  return String(Math.max(0, Math.floor(count))).padStart(7, "0");
}
