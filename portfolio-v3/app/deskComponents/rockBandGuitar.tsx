"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import GuitarHeroGame, { type GuitarRestingPose } from "./guitarHeroGame";

export default function RockBandGuitar({
  isUnderDesk = false,
}: {
  isUnderDesk?: boolean;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isShredding, setIsShredding] = useState(false);
  const [restingPose, setRestingPose] = useState<GuitarRestingPose | null>(null);

  const measureRestingPose = useCallback((): GuitarRestingPose | null => {
    const el = wrapperRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const width = el.offsetWidth;
    if (width <= 0) return null;
    return {
      centerX: rect.left + rect.width / 2,
      centerY: rect.top + rect.height / 2,
      width,
    };
  }, []);

  // Reset pop-up when panning back up to the desk
  useEffect(() => {
    if (!isUnderDesk && showPrompt) {
      const id = window.requestAnimationFrame(() => setShowPrompt(false));
      return () => window.cancelAnimationFrame(id);
    }
  }, [isUnderDesk, showPrompt]);

  // Dismiss "Click to shred" pop-up when clicking outside the guitar
  useEffect(() => {
    if (!showPrompt || isShredding) return;
    const handleOutsideClick = (e: PointerEvent) => {
      if (
        wrapperRef.current &&
        e.target instanceof Node &&
        wrapperRef.current.contains(e.target)
      ) {
        return;
      }
      setShowPrompt(false);
    };
    window.addEventListener("pointerdown", handleOutsideClick);
    return () => window.removeEventListener("pointerdown", handleOutsideClick);
  }, [showPrompt, isShredding]);

  const handleGuitarClick = () => {
    if (!isUnderDesk || isShredding) return;
    setShowPrompt(true);
  };

  const handleShredClick = () => {
    if (!isUnderDesk) return;
    setRestingPose(measureRestingPose());
    setShowPrompt(false);
    setIsShredding(true);
  };

  const handleCloseGame = useCallback(() => {
    setIsShredding(false);
  }, []);

  return (
    <>
      <div
        ref={wrapperRef}
        className={`absolute top-[50vh] left-[76%] z-[12] -translate-x-1/2 -translate-y-1/2 -rotate-[60deg] w-[120vh] aspect-[1840/831] pointer-events-none select-none ${
          isShredding ? "opacity-0" : "opacity-100"
        }`}
      >
        <img
          src="/media/desk/rockbandguitar.png"
          alt="Rock Band guitar"
          draggable={false}
          decoding="async"
          className="block w-full h-full object-contain pointer-events-none select-none"
        />

        {/* Click target matching the guitar body & neck silhouette */}
        {isUnderDesk && !isShredding && (
          <div
            role="button"
            tabIndex={0}
            aria-label="Rock Band guitar"
            onClick={(e) => {
              e.stopPropagation();
              handleGuitarClick();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                e.stopPropagation();
                handleGuitarClick();
              }
            }}
            className="absolute left-[7%] top-[21%] w-[86%] h-[58%] pointer-events-auto cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 rounded-xl"
          />
        )}

        {/* Counter-rotated "Click to shred" pop-up directly on the guitar */}
        {isUnderDesk && showPrompt && !isShredding && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleShredClick();
            }}
            className="font-shredder pointer-events-auto absolute left-[27%] top-[50%] z-20 -translate-x-1/2 -translate-y-1/2 rotate-[60deg] border-4 border-purple-400 bg-zinc-950/95 px-5 py-2.5 text-base tracking-[0.08em] text-purple-300 shadow-[5px_5px_0px_rgba(126,34,206,0.55)] hover:bg-purple-500 hover:border-purple-200 hover:text-white hover:scale-104 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
          >
            Click to shred
          </button>
        )}
      </div>

      {isShredding && (
        <GuitarHeroGame
          initialPose={restingPose}
          getRestingPose={measureRestingPose}
          onClose={handleCloseGame}
        />
      )}
    </>
  );
}
