"use client";

import { useCallback, useRef, useState } from "react";
import { apiUrl } from "@/app/_computerScreen/utils/apiBase";
import {
  ADAM_MODE_GAMES,
  OS_GAMES,
  STANDARD_OS_GAMES,
  type OsGameConfig,
} from "@/app/_computerScreen/utils/gamesCatalog";

export { ADAM_MODE_GAMES, OS_GAMES, STANDARD_OS_GAMES, type OsGameConfig };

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
  const isMutedRef = useRef(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const postAudioEvent = useCallback(
    (event: "mute.enable" | "mute.disable" | "audio.resume") => {
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      try {
        win.postMessage({ event }, window.location.origin);
      } catch {
        // Ignore cross-origin or detached frame errors
      }
    },
    []
  );

  const handleToggleMute = () => {
    const next = !isMutedRef.current;
    isMutedRef.current = next;
    setIsMuted(next);
    postAudioEvent(next ? "mute.enable" : "mute.disable");
  };

  const handleReload = () => {
    setLoaded(false);
    setLoadMuted(isMutedRef.current);
    setRefreshKey((prev) => prev + 1);
  };

  const iframeSrc = apiUrl(
    `/api/unity-game/${encodeURIComponent(game.unityGameId)}${
      loadMuted ? "?muted=1" : ""
    }`
  );

  return (
    <div
      onMouseDown={(e) => {
        e.stopPropagation();
        onFocusWindow?.();
        if (!isMutedRef.current) {
          postAudioEvent("audio.resume");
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
            title={isMuted ? `Unmute ${game.title}` : `Mute ${game.title}`}
            className={`win98-bevel px-2 py-0.5 text-[11px] font-bold cursor-pointer shrink-0 ${
              isMuted
                ? "bg-red-100 hover:bg-red-200 text-red-900"
                : "bg-[#ece9d8] hover:bg-white text-black"
            }`}
          >
            {isMuted ? "🔇 Muted" : "🔊 Sound"}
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
              postAudioEvent(isMutedRef.current ? "mute.enable" : "mute.disable");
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
