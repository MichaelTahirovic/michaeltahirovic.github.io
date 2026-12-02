"use client";

import { useControls } from "react-zoom-pan-pinch";
import { useRef, useState } from "react";

export interface DockTabItem {
  id: string;
  title: string;
  icon: string;
  isMinimized: boolean;
  isFocused: boolean;
}

function HomeButton({ escapeMatrix }: { escapeMatrix?: () => void }) {
  const { zoomOut, zoomIn, resetTransform } = useControls();
  const [zoomedOut, setZoomedOut] = useState(false);
  const isTransitioningRef = useRef(false);

  return (
    <button
      onClick={async () => {
        if (isTransitioningRef.current) return;
        isTransitioningRef.current = true;
        const nextZoomedOut = !zoomedOut;
        setZoomedOut(nextZoomedOut);

        if (nextZoomedOut) {
          zoomIn(0.5, 500, "easeInCubic");
          await new Promise((resolve) => setTimeout(resolve, 500));
          escapeMatrix?.();
          zoomOut(1, 550, "easeInOutQuad");
          await new Promise((resolve) => setTimeout(resolve, 550));
        } else {
          escapeMatrix?.();
          resetTransform(1200, "easeInOutQuad");
          await new Promise((resolve) => setTimeout(resolve, 1200));
        }

        isTransitioningRef.current = false;
      }}
      className="flex items-center justify-center shrink-0 w-16 h-16 rounded-3xl bg-gray-400 hover:bg-gray-600 hover:cursor-pointer"
    >
      <img src="/media/mtosLogo.svg" alt="Start" className="pointer-events-none select-none" />
    </button>
  );
}

export default function Dock({
  onMatrixEscape,
  dockItems = [],
  onSelectTab,
}: {
  onMatrixEscape?: () => void;
  dockItems?: DockTabItem[];
  onSelectTab?: (tabId: string) => void;
}) {
  return (
    <div className="absolute flex flex-row items-center gap-3 pl-4 pr-4 pt-2 pb-2 bottom-0 z-30 w-full h-20 bg-blue-400/80 border-t border-white/40">
      <HomeButton escapeMatrix={onMatrixEscape} />

      {dockItems.length > 0 && (
        <div className="h-12 w-[1px] bg-white/35 shrink-0" aria-hidden="true" />
      )}

      <div className="flex-1 flex items-center gap-2 overflow-x-auto min-w-0">
        {dockItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={() => onSelectTab?.(item.id)}
            title={item.isMinimized ? `Restore ${item.title}` : item.title}
            className={`flex items-center gap-2 h-12 min-w-[120px] max-w-[190px] px-2.5 rounded-[4px] border text-left text-white cursor-pointer transition-all ${
              item.isFocused
                ? "bg-[#1a4ba8] border-[#0e2d6b] shadow-[inset_1px_1px_3px_rgba(0,0,0,0.45)]"
                : item.isMinimized
                ? "bg-[#486ca8]/80 hover:bg-[#3a68be] border-white/30 opacity-85"
                : "bg-[#3273e8] hover:bg-[#4382f2] border-white/45 shadow-[0_1px_2px_rgba(0,0,0,0.3)]"
            }`}
          >
            <img
              src={item.icon}
              alt=""
              className="w-8 h-8 [image-rendering:pixelated] shrink-0 pointer-events-none select-none"
            />
            <span className="truncate text-xs font-bold [text-shadow:1px_1px_1px_rgba(0,0,0,0.45)]">
              {item.title}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
