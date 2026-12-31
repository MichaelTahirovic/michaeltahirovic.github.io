"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { GuitarSongChart, GuitarSongId } from "./guitarHeroCharts";

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function applyRubberBand(pos: number, maxIdx: number): number {
  if (pos < 0) return pos * 0.32;
  if (pos > maxIdx) return maxIdx + (pos - maxIdx) * 0.32;
  return pos;
}

function VinylRecordDisc({
  song,
  isSelected,
}: {
  song: GuitarSongChart;
  isSelected: boolean;
}) {
  const shortTitle =
    song.title.length > 18 ? song.title.slice(0, 17).trim() + "…" : song.title;
  const labelId = `vinyl-gloss-${song.id}`;
  const sheenId = `vinyl-sheen-${song.id}`;

  return (
    <div className="relative h-[clamp(96px,20vh,158px)] w-[clamp(96px,20vh,158px)] flex items-center justify-center">
      {/* Accent spotlight halo behind active centered record */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-4 rounded-full transition-opacity duration-300 ${
          isSelected ? "opacity-100" : "opacity-0"
        }`}
        style={{
          background: `radial-gradient(circle, rgba(168, 85, 247, 0.36) 0%, ${song.accentColor}30 45%, transparent 72%)`,
        }}
      />

      {/* Vinyl SVG disc (spins smoothly when centered) */}
      <svg
        viewBox="0 0 200 200"
        aria-hidden="true"
        className={`relative z-10 h-full w-full drop-shadow-[0_14px_26px_rgba(0,0,0,0.82)] ${
          isSelected ? "guitar-record-spin" : ""
        }`}
      >
        <defs>
          <radialGradient id={labelId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1b1e26" />
            <stop offset="55%" stopColor="#0f1116" />
            <stop offset="88%" stopColor="#151820" />
            <stop offset="100%" stopColor="#07080b" />
          </radialGradient>
          <linearGradient id={sheenId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
            <stop offset="48%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.14" />
          </linearGradient>
        </defs>

        {/* Outer vinyl edge */}
        <circle
          cx="100"
          cy="100"
          r="97"
          fill={`url(#${labelId})`}
          stroke={isSelected ? song.accentColor : "#2b303c"}
          strokeWidth={isSelected ? 2.6 : 1.8}
        />

        {/* Grooves */}
        {[89, 82, 75, 68, 61, 54, 47].map((r) => (
          <circle
            key={r}
            cx="100"
            cy="100"
            r={r}
            fill="none"
            stroke="#2a2f3b"
            strokeWidth="0.9"
            opacity={r % 2 === 0 ? 0.55 : 0.36}
          />
        ))}

        {/* Angled specular sheen cones */}
        <path
          d="M 100 100 L 142 12 A 97 97 0 0 1 190 64 Z"
          fill={`url(#${sheenId})`}
        />
        <path
          d="M 100 100 L 58 188 A 97 97 0 0 1 10 136 Z"
          fill={`url(#${sheenId})`}
        />

        {/* Outer rim specular arc */}
        <path
          d="M 100 11 A 89 89 0 0 1 174 52"
          fill="none"
          stroke="#94a3b8"
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity="0.48"
        />
        <path
          d="M 26 148 A 89 89 0 0 0 100 189"
          fill="none"
          stroke="#64748b"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.4"
        />

        {/* Center colored record label */}
        <circle
          cx="100"
          cy="100"
          r="38"
          fill={song.accentColor}
          stroke="#0b0d12"
          strokeWidth="2"
        />
        <circle
          cx="100"
          cy="100"
          r="33.5"
          fill="none"
          stroke="rgba(255,255,255,0.42)"
          strokeWidth="1"
          strokeDasharray="3 2"
        />

        {/* Label typography */}
        <text
          x="100"
          y="80"
          textAnchor="middle"
          fill="#0b0d12"
          fontSize="7.5"
          fontWeight="900"
          letterSpacing="1.4"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
        >
          {song.difficulty}
        </text>
        <text
          x="100"
          y="121"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="5.8"
          fontWeight="700"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
        >
          {shortTitle.toUpperCase()}
        </text>
        <text
          x="100"
          y="129.5"
          textAnchor="middle"
          fill="rgba(255,255,255,0.82)"
          fontSize="5"
          fontWeight="600"
          fontFamily="monospace"
        >
          {song.bpm} BPM
        </text>

        {/* Center spindle hole */}
        <circle
          cx="100"
          cy="100"
          r="7.2"
          fill="#d1d5db"
          stroke="#111827"
          strokeWidth="1.8"
        />
        <circle cx="100" cy="100" r="3.4" fill="#090d1a" />
      </svg>
    </div>
  );
}

export default function GuitarRecordCarousel({
  songs,
  selectedSongId,
  onSelectSong,
  onDoubleClickSelected,
}: {
  songs: readonly GuitarSongChart[];
  selectedSongId: GuitarSongId;
  onSelectSong: (songId: GuitarSongId) => void;
  onDoubleClickSelected?: (song: GuitarSongChart) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const rafRef = useRef<number | null>(null);
  const wheelSnapTimerRef = useRef<number | null>(null);

  const selectedIndex = Math.max(
    0,
    songs.findIndex((s) => s.id === selectedSongId)
  );
  const posRef = useRef(selectedIndex);
  const targetRef = useRef(selectedIndex);
  const velRef = useRef(0);
  const lastReportedIdxRef = useRef(selectedIndex);

  const isDraggingRef = useRef(false);
  const activePointerIdRef = useRef<number | null>(null);
  const dragStartXRef = useRef(0);
  const dragStartPosRef = useRef(0);
  const lastMoveXRef = useRef(0);
  const lastMoveTimeRef = useRef(0);
  const totalDragDistRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);

  const songsRef = useRef(songs);
  const onSelectSongRef = useRef(onSelectSong);

  useEffect(() => {
    songsRef.current = songs;
  }, [songs]);

  useEffect(() => {
    onSelectSongRef.current = onSelectSong;
  }, [onSelectSong]);

  const getSpacing = useCallback(() => {
    const w = containerRef.current?.clientWidth ?? 700;
    const h = containerRef.current?.clientHeight ?? 180;
    const byHeight = Math.round(h * 1.15);
    const byWidth = w < 520 ? 156 : 216;
    return Math.max(124, Math.min(byWidth, byHeight));
  }, []);

  const applyCardTransforms = useCallback(() => {
    const spacing = getSpacing();
    const pos = posRef.current;
    const count = songsRef.current.length;

    for (let i = 0; i < count; i++) {
      const el = cardRefs.current[i];
      if (!el) continue;
      const offset = i - pos;
      const absOffset = Math.abs(offset);
      const tx = offset * spacing;
      const scale = clamp(1 - absOffset * 0.24, 0.56, 1);
      const rotY = clamp(-offset * 22, -48, 48);
      const opacity = clamp(1 - absOffset * 0.44, 0.14, 1);
      const z = Math.round(100 - absOffset * 20);

      el.style.transform = `translate3d(-50%, -50%, 0) translate3d(${tx.toFixed(1)}px, 0px, 0px) perspective(900px) rotateY(${rotY.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      el.style.opacity = opacity.toFixed(3);
      el.style.zIndex = String(z);
    }
  }, [getSpacing]);

  const maybeReportNearest = useCallback((pos: number) => {
    const list = songsRef.current;
    if (list.length === 0) return;
    const nearest = clamp(Math.round(pos), 0, list.length - 1);
    if (nearest !== lastReportedIdxRef.current) {
      lastReportedIdxRef.current = nearest;
      onSelectSongRef.current(list[nearest].id);
    }
  }, []);

  const stopAnimation = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const startSpringTo = useCallback(
    (nextTarget: number) => {
      const maxIdx = Math.max(0, songsRef.current.length - 1);
      const clampedTarget = clamp(nextTarget, 0, maxIdx);
      targetRef.current = clampedTarget;
      stopAnimation();

      let lastTime = performance.now();
      const step = (now: number) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        const force = (targetRef.current - posRef.current) * 145;
        velRef.current = (velRef.current + force * dt) * Math.exp(-13.5 * dt);
        posRef.current += velRef.current * dt;

        applyCardTransforms();
        maybeReportNearest(posRef.current);

        if (
          Math.abs(targetRef.current - posRef.current) < 0.003 &&
          Math.abs(velRef.current) < 0.01
        ) {
          posRef.current = targetRef.current;
          velRef.current = 0;
          applyCardTransforms();
          maybeReportNearest(posRef.current);
          rafRef.current = null;
          return;
        }

        rafRef.current = window.requestAnimationFrame(step);
      };

      rafRef.current = window.requestAnimationFrame(step);
    },
    [applyCardTransforms, maybeReportNearest, stopAnimation]
  );

  // Sync external selectedSongId changes (e.g., ArrowLeft / ArrowRight keys)
  useEffect(() => {
    if (isDraggingRef.current) return;
    if (selectedIndex !== targetRef.current) {
      lastReportedIdxRef.current = selectedIndex;
      startSpringTo(selectedIndex);
    }
  }, [selectedIndex, startSpringTo]);

  // Initial placement + resize listener + re-layout when songs list changes (e.g. hidden music unlocked)
  useEffect(() => {
    applyCardTransforms();
    const handleResize = () => applyCardTransforms();
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      stopAnimation();
      if (wheelSnapTimerRef.current !== null) {
        window.clearTimeout(wheelSnapTimerRef.current);
        wheelSnapTimerRef.current = null;
      }
    };
  }, [applyCardTransforms, stopAnimation, songs.length]);

  // Non-passive horizontal/vertical wheel scroll listener
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      const delta =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) < 0.5) return;
      e.preventDefault();
      e.stopPropagation();

      stopAnimation();
      const spacing = getSpacing();
      const maxIdx = Math.max(0, songsRef.current.length - 1);
      const nextRaw = posRef.current + delta / spacing;
      posRef.current = clamp(applyRubberBand(nextRaw, maxIdx), -0.35, maxIdx + 0.35);
      velRef.current = 0;
      applyCardTransforms();
      maybeReportNearest(posRef.current);

      if (wheelSnapTimerRef.current !== null) {
        window.clearTimeout(wheelSnapTimerRef.current);
      }
      wheelSnapTimerRef.current = window.setTimeout(() => {
        wheelSnapTimerRef.current = null;
        startSpringTo(Math.round(posRef.current));
      }, 130);
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [
    applyCardTransforms,
    getSpacing,
    maybeReportNearest,
    startSpringTo,
    stopAnimation,
  ]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    stopAnimation();
    if (wheelSnapTimerRef.current !== null) {
      window.clearTimeout(wheelSnapTimerRef.current);
      wheelSnapTimerRef.current = null;
    }

    isDraggingRef.current = true;
    activePointerIdRef.current = e.pointerId;
    dragStartXRef.current = e.clientX;
    dragStartPosRef.current = posRef.current;
    lastMoveXRef.current = e.clientX;
    lastMoveTimeRef.current = performance.now();
    totalDragDistRef.current = 0;
    velRef.current = 0;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || activePointerIdRef.current !== e.pointerId) {
      return;
    }
    const now = performance.now();
    const spacing = getSpacing();
    const maxIdx = Math.max(0, songsRef.current.length - 1);
    const dx = e.clientX - dragStartXRef.current;
    totalDragDistRef.current = Math.max(totalDragDistRef.current, Math.abs(dx));

    const dt = Math.max(0.008, (now - lastMoveTimeRef.current) / 1000);
    const stepDx = e.clientX - lastMoveXRef.current;
    velRef.current = -stepDx / spacing / dt;
    lastMoveXRef.current = e.clientX;
    lastMoveTimeRef.current = now;

    const rawPos = dragStartPosRef.current - dx / spacing;
    posRef.current = applyRubberBand(rawPos, maxIdx);
    applyCardTransforms();
    maybeReportNearest(posRef.current);
  };

  const finishDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || activePointerIdRef.current !== e.pointerId) {
      return;
    }
    isDraggingRef.current = false;
    activePointerIdRef.current = null;
    setIsDragging(false);

    const maxIdx = Math.max(0, songsRef.current.length - 1);
    const projected = posRef.current + clamp(velRef.current * 0.16, -0.8, 0.8);
    const snapTarget = clamp(Math.round(projected), 0, maxIdx);
    startSpringTo(snapTarget);
  };

  const handleRecordClick = (idx: number, song: GuitarSongChart) => {
    if (totalDragDistRef.current >= 7) return;
    if (idx === selectedIndex) {
      onDoubleClickSelected?.(song);
    } else {
      startSpringTo(idx);
    }
  };

  const canPrev = selectedIndex > 0;
  const canNext = selectedIndex < songs.length - 1;

  return (
    <div className="relative flex flex-col items-center w-full shrink-0 select-none">
      {/* Carousel viewport */}
      <div className="relative w-full h-[clamp(112px,23vh,188px)] flex items-center justify-center border-2 border-zinc-600/80 bg-zinc-950/75 shadow-[inset_0_0_32px_rgba(168,85,247,0.12)]">
        {/* Previous record chevron */}
        <button
          type="button"
          aria-label="Previous record"
          disabled={!canPrev}
          onClick={() => startSpringTo(selectedIndex - 1)}
          className="absolute left-2 sm:left-3 z-[140] flex h-10 w-10 items-center justify-center border-2 border-zinc-400/70 bg-zinc-900/95 text-zinc-100 hover:border-purple-400 hover:bg-purple-950/80 hover:text-purple-200 disabled:opacity-25 disabled:cursor-default transition-all cursor-pointer"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
            <path
              d="M15 5l-7 7 7 7"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {/* Horizontal drag/scroll track */}
        <div
          ref={containerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          className={`relative h-full w-full overflow-hidden touch-pan-y ${
            isDragging ? "cursor-grabbing" : "cursor-grab"
          }`}
        >
          {songs.map((song, idx) => {
            const isSelected = idx === selectedIndex;
            return (
              <button
                key={song.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                type="button"
                aria-label={`${song.title} by ${song.artist} (${song.difficulty})`}
                aria-pressed={isSelected}
                onClick={() => handleRecordClick(idx, song)}
                className="absolute left-1/2 top-1/2 will-change-transform focus:outline-none cursor-pointer"
              >
                <VinylRecordDisc song={song} isSelected={isSelected} />
              </button>
            );
          })}
        </div>

        {/* Next record chevron */}
        <button
          type="button"
          aria-label="Next record"
          disabled={!canNext}
          onClick={() => startSpringTo(selectedIndex + 1)}
          className="absolute right-2 sm:right-3 z-[140] flex h-10 w-10 items-center justify-center border-2 border-zinc-400/70 bg-zinc-900/95 text-zinc-100 hover:border-purple-400 hover:bg-purple-950/80 hover:text-purple-200 disabled:opacity-25 disabled:cursor-default transition-all cursor-pointer"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
            <path
              d="M9 5l7 7-7 7"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      {/* Pagination bars & hint */}
      <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2">
        <div className="flex flex-wrap items-center justify-center gap-1">
          {songs.map((song, idx) => {
            const isSelected = idx === selectedIndex;
            return (
              <button
                key={song.id}
                type="button"
                aria-label={`Select ${song.title}`}
                onClick={() => startSpringTo(idx)}
                className={`h-1.5 border transition-all cursor-pointer ${
                  isSelected
                    ? "w-6 border-purple-200 bg-purple-400"
                    : "w-2.5 border-zinc-600 bg-zinc-700 hover:bg-zinc-500"
                }`}
              />
            );
          })}
        </div>
        <span className="hidden sm:inline text-[9px] font-semibold uppercase tracking-[0.15em] text-zinc-400">
          Drag or scroll records • Easy → Hard
        </span>
      </div>
    </div>
  );
}
