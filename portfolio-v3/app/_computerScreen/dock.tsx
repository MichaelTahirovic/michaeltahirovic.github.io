"use client";

import { useControls } from "react-zoom-pan-pinch";
import { useEffect, useRef, useState } from "react";

interface TraySocialLink {
  id: string;
  label: string;
  icon: string;
  isRoundBadge?: boolean;
}

const TRAY_SOCIAL_LINKS: TraySocialLink[] = [
  {
    id: "tab-instagram",
    label: "Instagram",
    icon: "/media/instagramLogo.png",
  },
  {
    id: "tab-linkedin",
    label: "LinkedIn",
    icon: "/media/linkedinLogo.png",
  },
  {
    id: "tab-github",
    label: "GitHub",
    icon: "/media/githubLogo.png",
    isRoundBadge: true,
  },
];

function SystemTray({
  onOpenSocialTab,
}: {
  onOpenSocialTab?: (tabId: string) => void;
}) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const intervalId = window.setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, []);

  const formattedTime = now
    ? now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    : "";
  const formattedDate = now
    ? now.toLocaleDateString([], {
        month: "numeric",
        day: "numeric",
        year: "numeric",
      })
    : "";
  const fullDateTooltip = now
    ? now.toLocaleDateString([], {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : undefined;

  return (
    <div className="flex items-center gap-2.5 h-12 px-3 rounded-[4px] bg-[#1676d2]/85 border border-white/40 shadow-[inset_1px_1px_3px_rgba(0,0,0,0.3)] shrink-0">
      <div className="flex items-center gap-1" aria-label="Social links">
        {TRAY_SOCIAL_LINKS.map((link) => (
          <button
            key={link.id}
            type="button"
            title={`Open ${link.label}`}
            aria-label={`Open ${link.label}`}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={() => onOpenSocialTab?.(link.id)}
            className="flex items-center justify-center w-7 h-7 rounded-[3px] bg-white/10 hover:bg-white/20 active:bg-black/15 transition-colors cursor-pointer"
          >
            <img
              src={link.icon}
              alt=""
              draggable={false}
              className={`w-5 h-5 object-contain pointer-events-none select-none ${
                link.isRoundBadge ? "rounded-full bg-white/95 p-[1px]" : ""
              }`}
            />
          </button>
        ))}
      </div>

      <div className="h-7 w-[1px] bg-white/30 shrink-0" aria-hidden="true" />

      <div
        title={fullDateTooltip}
        className="flex flex-col items-center justify-center min-w-[74px] text-white leading-tight select-none tabular-nums [text-shadow:1px_1px_1px_rgba(0,0,0,0.45)]"
      >
        <span className="text-xs font-semibold">{formattedTime}</span>
        <span className="text-[11px] opacity-95">{formattedDate}</span>
      </div>
    </div>
  );
}

export interface DockTabItem {
  id: string;
  title: string;
  icon: string;
  isRoundBadge?: boolean;
  isMinimized: boolean;
  isFocused: boolean;
}

const ZOOM_OUT_ENABLED = false;

function HomeButton({
  escapeMatrix,
  onZoomOutStart,
}: {
  escapeMatrix?: () => void;
  onZoomOutStart?: () => void;
}) {
  const { zoomOut, zoomIn, resetTransform } = useControls();
  const [zoomedOut, setZoomedOut] = useState(false);
  const isTransitioningRef = useRef(false);

  if (!ZOOM_OUT_ENABLED) {
    return (
      <div className="flex items-center justify-center shrink-0 w-16 h-16">
        <img src="/media/mtosLogo.svg" alt="MTOS" className="pointer-events-none select-none" />
      </div>
    );
  }

  return (
    <button
      onClick={async () => {
        if (isTransitioningRef.current) return;
        isTransitioningRef.current = true;
        const nextZoomedOut = !zoomedOut;
        setZoomedOut(nextZoomedOut);

        if (nextZoomedOut) {
          onZoomOutStart?.();
          await new Promise((resolve) => setTimeout(resolve, 450));
          escapeMatrix?.();
          zoomOut(1, 1650, "easeInOutCubic");
          await new Promise((resolve) => setTimeout(resolve, 1650));
        } else {
          escapeMatrix?.();
          resetTransform(1400, "easeInOutCubic");
          await new Promise((resolve) => setTimeout(resolve, 1400));
        }

        isTransitioningRef.current = false;
      }}
      className="flex items-center justify-center shrink-0 w-16 h-16 hover:bg-gray-200/10 hover:cursor-pointer"
    >
      <img src="/media/mtosLogo.svg" alt="Start" className="pointer-events-none select-none" />
    </button>
  );
}

export default function Dock({
  onMatrixEscape,
  dockItems = [],
  onSelectTab,
  onOpenSocialTab,
  onZoomOutStart,
}: {
  onMatrixEscape?: () => void;
  dockItems?: DockTabItem[];
  onSelectTab?: (tabId: string) => void;
  onOpenSocialTab?: (tabId: string) => void;
  onZoomOutStart?: () => void;
}) {
  return (
    <div className="absolute flex flex-row items-center gap-3 pl-4 pr-4 pt-2 pb-2 bottom-0 z-30 w-full h-20 bg-blue-400/80 border-t border-white/40">
      <HomeButton escapeMatrix={onMatrixEscape} onZoomOutStart={onZoomOutStart} />

      {dockItems.length > 0 && (
        <div className="h-12 w-[1px] bg-white/35 shrink-0" aria-hidden="true" />
      )}

      <div className="flex-1 flex items-center gap-2 overflow-x-auto min-w-0 py-1 scrollbar-dock">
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
              className={`w-8 h-8 object-contain shrink-0 pointer-events-none select-none ${
                item.isRoundBadge
                  ? "rounded-full bg-white/95 p-[2px]"
                  : "[image-rendering:pixelated]"
              }`}
            />
            <span className="truncate text-xs font-bold [text-shadow:1px_1px_1px_rgba(0,0,0,0.45)]">
              {item.title}
            </span>
          </button>
        ))}
      </div>

      <SystemTray onOpenSocialTab={onOpenSocialTab} />
    </div>
  );
}