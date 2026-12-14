"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { API_BASE_URL, apiUrl } from "@/app/_computerScreen/utils/apiBase";

interface NotePayload {
  text: string;
  timestamp: string;
  viewMoreUrl: string;
  imageUrl?: string;
}

interface NoteApiResponse {
  configured: boolean;
  note: NotePayload | null;
  profileUrl: string;
  error?: string;
}

interface NotesPageProps {
  isOpen: boolean;
}

const formatPostDateTime = (iso: string): string => {
  if (!iso) return "";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
};

const DEFAULT_PROFILE_URL = "https://www.threads.net/@sturdymikee";

async function readJsonResponse<T>(res: Response): Promise<T | null> {
  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return null;
  }
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function fetchNoteOfTheDay(forceRefresh: boolean): Promise<NoteApiResponse> {
  const snapshotPath = forceRefresh
    ? `/note-of-the-day.json?t=${Date.now()}`
    : "/note-of-the-day.json";
  const useStaticSnapshotOnly =
    process.env.NEXT_PUBLIC_STATIC_EXPORT === "true" && !API_BASE_URL;

  if (!useStaticSnapshotOnly) {
    try {
      const apiPath = forceRefresh
        ? `/api/note-of-the-day?t=${Date.now()}`
        : "/api/note-of-the-day";
      const res = await fetch(
        apiUrl(apiPath),
        forceRefresh ? { cache: "no-store" } : undefined
      );
      const data = await readJsonResponse<NoteApiResponse>(res);
      if (data && (data.note || data.configured || res.ok)) {
        return data;
      }
    } catch {
      // Fall back to static snapshot below
    }
  }

  try {
    const res = await fetch(
      snapshotPath,
      forceRefresh ? { cache: "no-store" } : undefined
    );
    const data = await readJsonResponse<NoteApiResponse>(res);
    if (res.ok && data) {
      return data;
    }
  } catch {
    // Ignore snapshot fetch error
  }

  return {
    configured: false,
    note: null,
    profileUrl: DEFAULT_PROFILE_URL,
  };
}

export default function NotesPage({ isOpen }: NotesPageProps) {
  const [note, setNote] = useState<NotePayload | null>(null);
  const [profileUrl, setProfileUrl] = useState<string>(DEFAULT_PROFILE_URL);
  const [isLoading, setIsLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const isFetchingRef = useRef(false);

  const loadNote = useCallback(async (forceRefresh = false) => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    setIsLoading(true);

    try {
      const data = await fetchNoteOfTheDay(forceRefresh);
      if (typeof data.profileUrl === "string" && data.profileUrl) {
        setProfileUrl(data.profileUrl);
      }
      setNote(data.note ?? null);
    } catch {
      setNote(null);
    } finally {
      isFetchingRef.current = false;
      setIsLoading(false);
      setHasLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!isOpen || hasLoaded) return;
    let cancelled = false;

    fetchNoteOfTheDay(false)
      .then((data) => {
        if (cancelled) return;
        if (typeof data.profileUrl === "string" && data.profileUrl) {
          setProfileUrl(data.profileUrl);
        }
        setNote(data.note ?? null);
      })
      .catch(() => {
        if (!cancelled) setNote(null);
      })
      .finally(() => {
        if (!cancelled) setHasLoaded(true);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, hasLoaded]);

  const formattedDate = note?.timestamp ? formatPostDateTime(note.timestamp) : "";
  const viewMoreHref = note?.viewMoreUrl || profileUrl;

  return (
    <div className="flex flex-col h-full w-full bg-[#d4d0c8] text-[#111827] p-1.5 gap-1.5 select-none overflow-hidden text-[12px]">
      {/* Classic Chatroom Header Bar */}
      <div className="bg-[#1e3a8a] text-white px-2 py-1 border border-[#0f172a] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className="w-2 h-2 rounded-full bg-[#22c55e] border border-white/70 shrink-0"
            aria-hidden="true"
          />
          <span className="font-mono text-[11px] font-bold truncate">
            #note-of-the-day
          </span>
        </div>

        <button
          type="button"
          disabled={isLoading}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => void loadNote(true)}
          className="px-2 py-0.5 text-[10px] font-bold bg-[#d4d0c8] text-[#111827] border-2 border-t-white border-l-white border-r-[#808080] border-b-[#808080] hover:bg-[#dedad2] active:border-t-[#808080] active:border-l-[#808080] active:border-r-white active:border-b-white disabled:opacity-60 cursor-pointer shrink-0"
        >
          {isLoading ? "..." : "Refresh"}
        </button>
      </div>

      {/* Recessed Chat Transcript Area */}
      <div
        onMouseDown={(e) => e.stopPropagation()}
        className="flex-1 min-h-0 bg-white border-2 border-t-[#808080] border-l-[#808080] border-r-white border-b-white overflow-y-auto scrollbar-retro p-2.5 flex flex-col gap-2"
      >
        {!hasLoaded ? (
          <p className="text-[11px] font-mono italic text-[#6b7280]">
            *** Connecting to room...
          </p>
        ) : note ? (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline flex-wrap gap-x-1.5 gap-y-0.5">
              <span className="text-[12px] font-bold text-[#0033cc]">
                sturdymikee
              </span>
              {formattedDate && (
                <time
                  dateTime={note.timestamp}
                  className="text-[10px] font-mono text-[#6b7280]"
                >
                  ({formattedDate})
                </time>
              )}
              <span className="text-[12px] font-bold text-[#0033cc]">:</span>
            </div>

            <p className="pl-2 border-l-2 border-[#e5e7eb] whitespace-pre-wrap break-words text-[13px] leading-snug text-[#111827] select-text">
              {note.text || "No text attached."}
            </p>

            {note.imageUrl && (
              <div className="mt-1 ml-2 max-w-[220px] border border-[#cbd5e1] bg-[#f8fafc] p-1">
                <img
                  src={note.imageUrl}
                  alt="Note attachment"
                  className="w-full h-auto max-h-36 object-cover"
                />
              </div>
            )}
          </div>
        ) : (
          <p className="text-[11px] font-mono italic text-[#6b7280] select-text">
            *** No messages posted yet. Check back soon.
          </p>
        )}
      </div>

      {/* Bottom Chat Status & View More Bar */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div className="flex-1 min-w-0 bg-[#f5f4ef] border-2 border-t-[#808080] border-l-[#808080] border-r-white border-b-white px-2 py-1 text-[10px] font-mono text-[#4b5563] truncate">
          {isLoading ? "Syncing room..." : "● sturdymikee is online"}
        </div>

        {viewMoreHref && (
          <a
            href={viewMoreHref}
            target="_blank"
            rel="noopener noreferrer"
            onMouseDown={(e) => e.stopPropagation()}
            className="px-2.5 py-1 text-[11px] font-bold bg-[#d4d0c8] text-[#111827] border-2 border-t-white border-l-white border-r-[#808080] border-b-[#808080] hover:bg-[#dedad2] active:border-t-[#808080] active:border-l-[#808080] active:border-r-white active:border-b-white cursor-pointer shrink-0 flex items-center gap-1"
          >
            <span>View more</span>
            <span aria-hidden="true">↗</span>
          </a>
        )}
      </div>
    </div>
  );
}
