"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiUrl } from "@/app/_computerScreen/utils/apiBase";
import {
  ADAM_MODE_GAMES,
  OS_GAMES,
  STANDARD_OS_GAMES,
  type OsGameConfig,
} from "@/app/_computerScreen/utils/gamesCatalog";

export { ADAM_MODE_GAMES, OS_GAMES, STANDARD_OS_GAMES, type OsGameConfig };

interface MtosGameFrameWindow extends Window {
  __mtosApplyMute?: (muted: boolean) => void;
  __mtosResumeAudio?: () => void;
}

export default function GameEmbed({
  game,
  isInteracting = false,
  isPoweredOff = false,
  onFocusWindow,
}: {
  game: OsGameConfig;
  isInteracting?: boolean;
  isPoweredOff?: boolean;
  onFocusWindow?: () => void;
}) {
  const [refreshKey, setRefreshKey] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [loadMuted, setLoadMuted] = useState(false);
  const [isAudioSuspended, setIsAudioSuspended] = useState(false);
  const isMutedRef = useRef(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const postAudioEvent = useCallback(
    (event: "mute.enable" | "mute.disable" | "audio.resume" | "audio.query") => {
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      try {
        win.postMessage({ event }, "*");
      } catch {
        // Ignore detached frame errors
      }
    },
    []
  );

  // Try synchronous same-origin call first so browser user-activation is preserved
  // (critical for Safari/Firefox), falling back to postMessage if cross-origin.
  const syncApplyMute = useCallback(
    (muted: boolean) => {
      const win = iframeRef.current?.contentWindow as MtosGameFrameWindow | null;
      if (!win) return;
      try {
        if (typeof win.__mtosApplyMute === "function") {
          win.__mtosApplyMute(muted);
          return;
        }
      } catch {
        // Cross-origin frame — fall back to postMessage
      }
      postAudioEvent(muted ? "mute.enable" : "mute.disable");
    },
    [postAudioEvent]
  );

  const syncResumeAudio = useCallback(() => {
    const win = iframeRef.current?.contentWindow as MtosGameFrameWindow | null;
    if (!win) return;
    try {
      if (typeof win.__mtosResumeAudio === "function") {
        win.__mtosResumeAudio();
        return;
      }
    } catch {
      // Cross-origin frame — fall back to postMessage
    }
    postAudioEvent("audio.resume");
  }, [postAudioEvent]);

  // Listen for live audio state reports from the game iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const win = iframeRef.current?.contentWindow;
      if (!win || event.source !== win) return;
      const data = event.data as { event?: unknown; state?: unknown } | null;
      if (data && typeof data === "object" && data.event === "mtos.audioState") {
        setIsAudioSuspended(data.state === "suspended");
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  // Any user gesture in the parent OS (even while the game is still downloading)
  // synchronously unlocks the iframe's pre-warmed AudioContext.
  useEffect(() => {
    if (isPoweredOff || isMuted) return;

    const unlock = () => {
      if (!isMutedRef.current) {
        syncResumeAudio();
      }
    };

    window.addEventListener("pointerdown", unlock, {
      capture: true,
      passive: true,
    });
    window.addEventListener("keydown", unlock, {
      capture: true,
      passive: true,
    });
    return () => {
      window.removeEventListener("pointerdown", unlock, { capture: true });
      window.removeEventListener("keydown", unlock, { capture: true });
    };
  }, [isPoweredOff, isMuted, syncResumeAudio]);

  const handleToggleMute = () => {
    if (!isMutedRef.current && isAudioSuspended) {
      syncResumeAudio();
      return;
    }
    const next = !isMutedRef.current;
    isMutedRef.current = next;
    setIsMuted(next);
    syncApplyMute(next);
  };

  const handleReload = () => {
    setLoaded(false);
    setIsAudioSuspended(false);
    setLoadMuted(isMutedRef.current);
    setRefreshKey((prev) => prev + 1);
  };

  const iframeSrc = game.unityGameId
    ? apiUrl(
        `/api/unity-game/${encodeURIComponent(game.unityGameId)}${
          loadMuted ? "?muted=1" : ""
        }`
      )
    : `${game.embedUrl}${loadMuted ? (game.embedUrl.includes("?") ? "&muted=1" : "?muted=1") : ""}`;

  const showEnablePrompt = !isMuted && isAudioSuspended;

  return (
    <div
      onMouseDown={(e) => {
        e.stopPropagation();
        onFocusWindow?.();
        if (!isMutedRef.current) {
          syncResumeAudio();
        }
      }}
      className="flex flex-col w-full h-full bg-[#ece9d8] text-black overflow-hidden"
    >
      {/* Classic WinXP Utility Bar */}
      <div className="flex items-center justify-between gap-2 px-2 py-1 bg-[#ece9d8] border-b border-[#aca899] shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <img
            src={game.icon}
            alt=""
            className="w-4 h-4 object-contain shrink-0 pointer-events-none select-none"
          />
          <span className="text-[11px] font-bold text-[#111827] truncate">
            {game.title}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={handleToggleMute}
            aria-pressed={isMuted}
            title={
              isMuted
                ? `Unmute ${game.title}`
                : showEnablePrompt
                ? `Click to enable sound for ${game.title}`
                : `Mute ${game.title}`
            }
            className={`win98-bevel px-2 py-0.5 text-[11px] font-bold cursor-pointer shrink-0 ${
              isMuted
                ? "bg-red-100 hover:bg-red-200 text-red-900"
                : showEnablePrompt
                ? "bg-amber-200 hover:bg-amber-100 text-amber-950"
                : "bg-[#ece9d8] hover:bg-white text-black"
            }`}
          >
            {isMuted
              ? "🔇 Muted"
              : showEnablePrompt
              ? "🔊 Enable Sound"
              : "🔊 Sound"}
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={handleReload}
            title={`Reload ${game.title}`}
            className="win98-bevel bg-[#ece9d8] hover:bg-white px-2 py-0.5 text-[11px] font-bold text-black cursor-pointer shrink-0"
          >
            ↻ Reload
          </button>
          <a
            href={game.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            onMouseDown={(e) => e.stopPropagation()}
            title={`Open ${game.title} in a new browser tab`}
            className="win98-bevel bg-[#ece9d8] hover:bg-white px-2 py-0.5 text-[11px] font-bold text-[#003c74] cursor-pointer shrink-0"
          >
            Open ↗
          </a>
        </div>
      </div>

      {/* Game Viewport */}
      <div className="relative flex-1 min-h-0 w-full bg-black overflow-hidden">
        {!loaded && !isPoweredOff && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-black text-zinc-200 text-xs">
            <div className="w-6 h-6 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
            <span>Loading {game.title}...</span>
          </div>
        )}
        {!isPoweredOff && (
          <iframe
            ref={iframeRef}
            key={refreshKey}
            src={iframeSrc}
            title={game.title}
            allow="autoplay *; fullscreen *; gamepad *; pointer-lock *"
            allowFullScreen
            onLoad={() => {
              setLoaded(true);
              syncApplyMute(isMutedRef.current);
              postAudioEvent("audio.query");
            }}
            className={`block w-full h-full border-0 bg-black ${
              isInteracting ? "pointer-events-none" : ""
            }`}
          />
        )}
      </div>
    </div>
  );
}
