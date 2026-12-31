"use client";

import { triggerMichaelAiEvent } from "@/app/_computerScreen/utils/michaelAiStore";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export interface Preview3DOriginRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface Preview3DItem {
  id: string;
  title?: string;
  /** Base rendered width in px before responsive viewport fitting. */
  width: number;
  /** Base rendered height in px before responsive viewport fitting. */
  height: number;
  /** Slab thickness in px (defaults to 4 for printed items like photos). */
  depth?: number;
  /** Fallback solid color for the 4 side edges. */
  edgeColor?: string;
  initialRotation?: { x: number; y: number };
  originRect?: Preview3DOriginRect | null;
  front: ReactNode;
  back: ReactNode;
  leftFace?: ReactNode;
  rightFace?: ReactNode;
  topFace?: ReactNode;
  bottomFace?: ReactNode;
  /** Optional audio file path played when this 3D preview is opened. */
  soundEffect?: string;
  /** Playback volume in [0, 1] for soundEffect (defaults to 0.7). */
  soundVolume?: number;
  /** Optional start offset in seconds to skip leading silence in soundEffect. */
  soundStartOffset?: number;
  /** Optional delay in ms after sound playback begins before starting the 3D preview animation (defaults to 140 when soundEffect is set). */
  soundLeadDelayMs?: number;
}

export interface Preview3DContextValue {
  activePreview: Preview3DItem | null;
  open3DPreview: (item: Preview3DItem) => void;
  close3DPreview: () => void;
}

const Preview3DContext = createContext<Preview3DContextValue>({
  activePreview: null,
  open3DPreview: () => {},
  close3DPreview: () => {},
});

export function usePreview3D(): Preview3DContextValue {
  return useContext(Preview3DContext);
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function Preview3DModal({
  item,
  onClose,
}: {
  item: Preview3DItem;
  onClose: () => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const backdropDownRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const flipRafRef = useRef<number | null>(null);

  const initialX = item.initialRotation?.x ?? 0;
  const initialY = item.initialRotation?.y ?? 0;
  const rotRef = useRef({ x: initialX, y: initialY });
  const velRef = useRef({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [entered, setEntered] = useState(false);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== "undefined" ? window.innerWidth : 1280,
    h: typeof window !== "undefined" ? window.innerHeight : 720,
  }));

  const maxRenderW = viewport.w * 0.8;
  const maxRenderH = Math.min(viewport.h * 0.76, Math.max(200, viewport.h - 170));
  const fitScale = Math.max(
    0.2,
    Math.min(maxRenderW / item.width, maxRenderH / item.height)
  );
  const renderW = item.width * fitScale;
  const renderH = item.height * fitScale;
  const depth = Math.max(2, (item.depth ?? 4) * fitScale);
  const hd = depth / 2;
  const perspectivePx = Math.max(
    1100,
    Math.round(Math.max(renderW, renderH) * 2.4)
  );
  const edgeColor = item.edgeColor ?? "#e6e1d6";

  const applyRotation = useCallback(() => {
    const { x, y } = rotRef.current;
    if (stageRef.current) {
      stageRef.current.style.transform = `rotateX(${x.toFixed(2)}deg) rotateY(${y.toFixed(2)}deg)`;
    }
    if (sheenRef.current) {
      const normalizedY = (((y % 360) + 540) % 360) - 180;
      const glarePos = clamp(50 + normalizedY * 0.85, 0, 100);
      const glareAlpha = clamp(
        0.06 + (1 - Math.abs(normalizedY) / 90) * 0.16,
        0,
        0.22
      );
      sheenRef.current.style.background = `linear-gradient(${(115 + x * 0.5).toFixed(1)}deg, transparent ${(glarePos - 28).toFixed(1)}%, rgba(255,255,255,${glareAlpha.toFixed(3)}) ${glarePos.toFixed(1)}%, transparent ${(glarePos + 28).toFixed(1)}%)`;
    }
  }, []);

  const cancelAnimations = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (flipRafRef.current !== null) {
      window.cancelAnimationFrame(flipRafRef.current);
      flipRafRef.current = null;
    }
  }, []);

  // Compute entrance transform from originRect to screen center
  const entranceTransform = useMemo(() => {
    if (entered || !item.originRect) {
      return "translate3d(0px, 0px, 0px) scale(1)";
    }
    const r = item.originRect;
    const dx = r.left + r.width / 2 - viewport.w / 2;
    const dy = r.top + r.height / 2 - viewport.h / 2;
    const s = clamp(Math.min(r.width / renderW, r.height / renderH), 0.06, 1);
    return `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0px) scale(${s.toFixed(3)})`;
  }, [entered, item.originRect, renderW, renderH, viewport.w, viewport.h]);

  useEffect(() => {
    applyRotation();
    const id = window.requestAnimationFrame(() => setEntered(true));
    const handleResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("resize", handleResize);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(id);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("keydown", handleKeyDown);
      cancelAnimations();
    };
  }, [applyRotation, cancelAnimations, onClose]);

  useEffect(() => {
    if (!isDragging) return;
    const prevCursor = document.body.style.cursor;
    document.body.style.cursor = "grabbing";
    return () => {
      document.body.style.cursor = prevCursor;
    };
  }, [isDragging]);

  const startInertia = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const tick = () => {
      velRef.current.x *= 0.92;
      velRef.current.y *= 0.92;
      if (
        Math.abs(velRef.current.x) < 0.04 &&
        Math.abs(velRef.current.y) < 0.04
      ) {
        velRef.current.x = 0;
        velRef.current.y = 0;
        rafRef.current = null;
        return;
      }
      rotRef.current.y += velRef.current.y;
      rotRef.current.x = clamp(rotRef.current.x + velRef.current.x, -75, 75);
      applyRotation();
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    cancelAnimations();
    velRef.current = { x: 0, y: 0 };
    setIsDragging(true);

    let lastX = e.clientX;
    let lastY = e.clientY;

    const handleMove = (ev: PointerEvent) => {
      const dx = ev.clientX - lastX;
      const dy = ev.clientY - lastY;
      lastX = ev.clientX;
      lastY = ev.clientY;

      const dRotY = dx * 0.55;
      const dRotX = -dy * 0.45;
      rotRef.current.y += dRotY;
      rotRef.current.x = clamp(rotRef.current.x + dRotX, -75, 75);
      velRef.current.y = dRotY * 0.85;
      velRef.current.x = dRotX * 0.85;
      applyRotation();
    };

    const handleEnd = () => {
      setIsDragging(false);
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleEnd);
      window.removeEventListener("pointercancel", handleEnd);
      if (
        Math.abs(velRef.current.x) >= 0.08 ||
        Math.abs(velRef.current.y) >= 0.08
      ) {
        startInertia();
      }
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleEnd);
    window.addEventListener("pointercancel", handleEnd);
  };

  const handleFlip = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    cancelAnimations();
    velRef.current = { x: 0, y: 0 };

    const startY = rotRef.current.y;
    const startX = rotRef.current.x;
    const targetY = startY + 180;
    const targetX = -startX;
    const startTime = performance.now();
    const duration = 520;

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      rotRef.current.y = startY + (targetY - startY) * eased;
      rotRef.current.x = startX + (targetX - startX) * eased;
      applyRotation();
      if (t < 1) {
        flipRafRef.current = window.requestAnimationFrame(step);
      } else {
        flipRafRef.current = null;
      }
    };

    flipRafRef.current = window.requestAnimationFrame(step);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.title ? `3D preview of ${item.title}` : "3D preview"}
      onPointerDown={(e) => {
        backdropDownRef.current = e.target === e.currentTarget;
      }}
      onPointerUp={(e) => {
        if (backdropDownRef.current && e.target === e.currentTarget) {
          onClose();
        }
        backdropDownRef.current = false;
      }}
      className={`fixed inset-0 z-[400] flex items-center justify-center bg-neutral-950/75 backdrop-blur-[4px] select-none transition-opacity duration-300 ${
        entered ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* Top-right close button */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close 3D preview"
        className="fixed top-5 right-5 z-[420] flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/45 text-xl leading-none text-white/90 transition-colors hover:bg-white/15 cursor-pointer"
      >
        ×
      </button>

      {/* Entrance & responsive perspective stage */}
      <div
        style={{
          perspective: `${perspectivePx}px`,
          transform: entranceTransform,
          transition: "transform 380ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className="relative flex items-center justify-center pointer-events-none"
      >
        <div
          ref={stageRef}
          onPointerDown={handleStagePointerDown}
          style={{
            width: `${renderW.toFixed(1)}px`,
            height: `${renderH.toFixed(1)}px`,
            transformStyle: "preserve-3d",
            transform: `rotateX(${initialX}deg) rotateY(${initialY}deg)`,
          }}
          className="relative pointer-events-auto cursor-grab active:cursor-grabbing touch-none will-change-transform"
        >
          {/* Front face */}
          <div
            style={{
              transform: `translateZ(${hd.toFixed(2)}px)`,
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
            }}
            className="absolute inset-0 overflow-hidden"
          >
            <div
              style={{ containerType: "inline-size" }}
              className="relative w-full h-full"
            >
              {item.front}
            </div>
            <div
              ref={sheenRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
            />
          </div>

          {/* Back face */}
          <div
            style={{
              transform: `rotateY(180deg) translateZ(${hd.toFixed(2)}px)`,
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
            }}
            className="absolute inset-0 overflow-hidden"
          >
            <div
              style={{ containerType: "inline-size" }}
              className="relative w-full h-full"
            >
              {item.back}
            </div>
          </div>

          {/* Right edge */}
          <div
            aria-hidden="true"
            style={{
              width: `${depth.toFixed(2)}px`,
              height: `${renderH.toFixed(1)}px`,
              left: "50%",
              top: "0",
              marginLeft: `${(-hd).toFixed(2)}px`,
              backgroundColor: edgeColor,
              transform: `rotateY(90deg) translateZ(${(renderW / 2).toFixed(2)}px)`,
            }}
            className="absolute overflow-hidden"
          >
            {item.rightFace}
          </div>

          {/* Left edge */}
          <div
            aria-hidden="true"
            style={{
              width: `${depth.toFixed(2)}px`,
              height: `${renderH.toFixed(1)}px`,
              left: "50%",
              top: "0",
              marginLeft: `${(-hd).toFixed(2)}px`,
              backgroundColor: edgeColor,
              transform: `rotateY(-90deg) translateZ(${(renderW / 2).toFixed(2)}px)`,
            }}
            className="absolute overflow-hidden"
          >
            {item.leftFace}
          </div>

          {/* Top edge */}
          <div
            aria-hidden="true"
            style={{
              width: `${renderW.toFixed(1)}px`,
              height: `${depth.toFixed(2)}px`,
              left: "0",
              top: "50%",
              marginTop: `${(-hd).toFixed(2)}px`,
              backgroundColor: edgeColor,
              transform: `rotateX(90deg) translateZ(${(renderH / 2).toFixed(2)}px)`,
            }}
            className="absolute overflow-hidden"
          >
            {item.topFace}
          </div>

          {/* Bottom edge */}
          <div
            aria-hidden="true"
            style={{
              width: `${renderW.toFixed(1)}px`,
              height: `${depth.toFixed(2)}px`,
              left: "0",
              top: "50%",
              marginTop: `${(-hd).toFixed(2)}px`,
              backgroundColor: edgeColor,
              transform: `rotateX(-90deg) translateZ(${(renderH / 2).toFixed(2)}px)`,
            }}
            className="absolute overflow-hidden"
          >
            {item.bottomFace}
          </div>
        </div>
      </div>

      {/* Bottom control bar */}
      <div className="fixed bottom-[clamp(12px,2vh,28px)] inset-x-0 z-[420] flex flex-col items-center gap-2 pointer-events-none">
        <button
          type="button"
          onClick={handleFlip}
          className="pointer-events-auto rounded-full border border-white/25 bg-black/50 px-4 py-1.5 text-xs font-medium tracking-wide text-white/90 transition-colors hover:bg-white/15 cursor-pointer"
        >
          Flip
        </button>
        <p className="text-[11px] tracking-wide text-white/60">
          Drag to rotate &bull; Click outside or press Esc to close
        </p>
      </div>
    </div>
  );
}

export function Preview3DProvider({
  isEnabled = true,
  children,
}: {
  isEnabled?: boolean;
  children: ReactNode;
}) {
  const [activePreview, setActivePreview] = useState<Preview3DItem | null>(null);
  const audioCacheRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const isEnabledRef = useRef(isEnabled);
  const pendingOpenTimerRef = useRef<number | null>(null);
  const openRequestIdRef = useRef(0);

  const playPreviewSound = useCallback(
    (src: string, volume = 0.7, startOffset = 0): Promise<void> => {
      if (typeof window === "undefined") return Promise.resolve();
      let audio = audioCacheRef.current.get(src);
      if (!audio) {
        audio = new Audio(src);
        audio.preload = "auto";
        audioCacheRef.current.set(src, audio);
      }
      audio.volume = clamp(volume, 0, 1);

      const safeOffset = Math.max(0, startOffset);
      const seekToStart = () => {
        try {
          audio.currentTime = safeOffset;
        } catch {
          // Ignore if metadata is not yet loaded
        }
      };

      if (audio.readyState >= 1) {
        seekToStart();
      } else {
        audio.addEventListener("loadedmetadata", seekToStart, { once: true });
      }

      const playPromise = audio.play();
      if (!playPromise) return Promise.resolve();

      return playPromise.then(
        () => {
          if (safeOffset > 0 && audio.currentTime < safeOffset - 0.05) {
            seekToStart();
          }
        },
        () => {}
      );
    },
    []
  );

  useEffect(() => {
    const cache = audioCacheRef.current;
    return () => {
      openRequestIdRef.current += 1;
      if (pendingOpenTimerRef.current !== null) {
        window.clearTimeout(pendingOpenTimerRef.current);
        pendingOpenTimerRef.current = null;
      }
      cache.forEach((audio) => audio.pause());
      cache.clear();
    };
  }, []);

  useEffect(() => {
    isEnabledRef.current = isEnabled;
    if (!isEnabled) {
      openRequestIdRef.current += 1;
      if (pendingOpenTimerRef.current !== null) {
        window.clearTimeout(pendingOpenTimerRef.current);
        pendingOpenTimerRef.current = null;
      }
      audioCacheRef.current.forEach((audio) => audio.pause());
    }
  }, [isEnabled]);

  const open3DPreview = useCallback(
    (item: Preview3DItem) => {
      if (!isEnabledRef.current) return;
      triggerMichaelAiEvent("preview-3d", { label: item.title });
      if (pendingOpenTimerRef.current !== null) {
        window.clearTimeout(pendingOpenTimerRef.current);
        pendingOpenTimerRef.current = null;
      }
      const requestId = ++openRequestIdRef.current;

      if (!item.soundEffect) {
        setActivePreview(item);
        return;
      }

      const leadDelayMs = Math.max(0, item.soundLeadDelayMs ?? 140);
      let settled = false;

      const scheduleOpen = () => {
        if (
          settled ||
          requestId !== openRequestIdRef.current ||
          !isEnabledRef.current
        ) {
          return;
        }
        settled = true;
        if (pendingOpenTimerRef.current !== null) {
          window.clearTimeout(pendingOpenTimerRef.current);
          pendingOpenTimerRef.current = null;
        }
        pendingOpenTimerRef.current = window.setTimeout(() => {
          pendingOpenTimerRef.current = null;
          if (requestId === openRequestIdRef.current && isEnabledRef.current) {
            setActivePreview(item);
          }
        }, leadDelayMs);
      };

      pendingOpenTimerRef.current = window.setTimeout(() => {
        pendingOpenTimerRef.current = null;
        if (
          !settled &&
          requestId === openRequestIdRef.current &&
          isEnabledRef.current
        ) {
          settled = true;
          setActivePreview(item);
        }
      }, 450 + leadDelayMs);

      void playPreviewSound(
        item.soundEffect,
        item.soundVolume,
        item.soundStartOffset
      ).finally(scheduleOpen);
    },
    [playPreviewSound]
  );

  const close3DPreview = useCallback(() => {
    openRequestIdRef.current += 1;
    if (pendingOpenTimerRef.current !== null) {
      window.clearTimeout(pendingOpenTimerRef.current);
      pendingOpenTimerRef.current = null;
    }
    setActivePreview(null);
  }, []);

  const value = useMemo<Preview3DContextValue>(
    () => ({
      activePreview: isEnabled ? activePreview : null,
      open3DPreview,
      close3DPreview,
    }),
    [isEnabled, activePreview, open3DPreview, close3DPreview]
  );

  return (
    <Preview3DContext.Provider value={value}>
      {children}
      {isEnabled && activePreview && (
        <Preview3DModal
          key={activePreview.id}
          item={activePreview}
          onClose={close3DPreview}
        />
      )}
    </Preview3DContext.Provider>
  );
}
