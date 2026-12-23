"use client";

import { useState } from "react";

export interface OsGameConfig {
  id: string;
  tabId: string;
  title: string;
  icon: string;
  embedUrl: string;
  externalUrl: string;
}

export const OS_GAMES: readonly OsGameConfig[] = [
  {
    id: "cowboys-on-the-moon",
    tabId: "tab-game-cowboys-on-the-moon",
    title: "Cowboys on the Moon",
    icon: "/media/desk/controller.png",
    embedUrl:
      "https://play.unity.com/api/v1/games/game/3e705ac4-6ac1-4a83-b99a-dcbfc0bae2a5/build/latest/frame",
    externalUrl:
      "https://play.unity.com/en/games/3e705ac4-6ac1-4a83-b99a-dcbfc0bae2a5/cowboys-on-the-moon",
  },
  {
    id: "portfolio-project",
    tabId: "tab-game-portfolio-project",
    title: "Portfolio Project",
    icon: "/media/desk/controller.png",
    embedUrl:
      "https://play.unity.com/api/v1/games/game/e70c8b82-f856-4797-8bc4-5ea2d0387d59/build/latest/frame",
    externalUrl:
      "https://play.unity.com/en/games/e70c8b82-f856-4797-8bc4-5ea2d0387d59/portfolio-project",
  },
  {
    id: "2-player-car-obstacle-game",
    tabId: "tab-game-2-player-car-obstacle-game",
    title: "2 Player Car Obstacle Game",
    icon: "/media/desk/controller.png",
    embedUrl:
      "https://play.unity.com/api/v1/games/game/ec60e3a6-4181-4835-8176-aca1bbc4497d/build/latest/frame",
    externalUrl:
      "https://play.unity.com/en/games/ec60e3a6-4181-4835-8176-aca1bbc4497d/2-player-car-obstacle-game",
  },
];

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

  const handleReload = () => {
    setLoaded(false);
    setRefreshKey((prev) => prev + 1);
  };

  return (
    <div
      onMouseDown={(e) => {
        e.stopPropagation();
        onFocusWindow?.();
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
            key={refreshKey}
            src={game.embedUrl}
            title={game.title}
            allow="autoplay; fullscreen; gamepad; pointer-lock"
            allowFullScreen
            onLoad={() => setLoaded(true)}
            className={`block w-full h-full border-0 bg-black ${
              isInteracting ? "pointer-events-none" : ""
            }`}
          />
        )}
      </div>
    </div>
  );
}
