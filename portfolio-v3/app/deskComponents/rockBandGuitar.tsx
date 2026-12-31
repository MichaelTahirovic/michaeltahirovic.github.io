"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { triggerMichaelAiEvent } from "@/app/_computerScreen/utils/michaelAiStore";
import { useCutoutSrc } from "./cutoutImage";
import { useDestruction } from "./destructionMode";
import GuitarHeroGame, { type GuitarRestingPose } from "./guitarHeroGame";

const GUITAR_CUTOUT_OPTS = { mode: "border" as const };
const GUITAR_SRCS: Record<0 | 1 | 2, string> = {
  0: "/media/desk/rockbandguitar.png",
  1: "/media/desk/Stage%201/stage1guitar.jpeg",
  2: "/media/desk/Stage%202/stage2guitar.jpeg",
};

export default function RockBandGuitar({
  isUnderDesk = false,
}: {
  isUnderDesk?: boolean;
}) {
  const { isActive: isDestructionActive, isZoomedOut, stages, hitCounts, hitObject } =
    useDestruction();

  const wrapperRef = useRef<HTMLDivElement>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isShredding, setIsShredding] = useState(false);
  const [restingPose, setRestingPose] = useState<GuitarRestingPose | null>(null);

  const stage = stages.guitar;
  const cutout = useCutoutSrc(
    stage > 0 ? GUITAR_SRCS[stage] : null,
    GUITAR_CUTOUT_OPTS
  );
  const src = stage > 0 ? cutout ?? GUITAR_SRCS[0] : GUITAR_SRCS[0];
  const canSmash = isDestructionActive && isZoomedOut && isUnderDesk;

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

  // Reset pop-up when panning back up to the desk or entering destruction mode
  useEffect(() => {
    if ((!isUnderDesk || isDestructionActive) && showPrompt) {
      const id = window.requestAnimationFrame(() => setShowPrompt(false));
      return () => window.cancelAnimationFrame(id);
    }
  }, [isUnderDesk, isDestructionActive, showPrompt]);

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

  const handleGuitarClick = (e: React.MouseEvent<HTMLElement>) => {
    if (!isUnderDesk || isShredding) return;
    if (isDestructionActive) {
      hitObject("guitar", e.clientX, e.clientY);
      return;
    }
    setShowPrompt(true);
  };

  const handleShredClick = () => {
    if (!isUnderDesk || isDestructionActive) return;
    setRestingPose(measureRestingPose());
    setShowPrompt(false);
    setIsShredding(true);
    triggerMichaelAiEvent("guitar-shred");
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
        <div
          key={hitCounts.guitar}
          className={`relative w-full h-full ${
            canSmash && hitCounts.guitar > 0 ? "destruction-buckle" : ""
          }`}
        >
          <img
            src={src}
            alt="Rock Band guitar"
            draggable={false}
            decoding="async"
            className="block w-full h-full object-contain pointer-events-none select-none"
          />
        </div>

        {/* Click target matching the guitar body & neck silhouette */}
        {isUnderDesk && !isShredding && (
          <div
            role="button"
            tabIndex={0}
            aria-label={canSmash ? "Smash Rock Band guitar" : "Rock Band guitar"}
            onClick={(e) => {
              e.stopPropagation();
              handleGuitarClick(e);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                e.stopPropagation();
                if (isDestructionActive) {
                  const rect = e.currentTarget.getBoundingClientRect();
                  hitObject(
                    "guitar",
                    rect.left + rect.width / 2,
                    rect.top + rect.height / 2
                  );
                } else {
                  setShowPrompt(true);
                }
              }
            }}
            className="absolute left-[7%] top-[21%] w-[86%] h-[58%] pointer-events-auto cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 rounded-xl"
          />
        )}

        {/* Counter-rotated "Click to shred" pop-up directly on the guitar */}
        {isUnderDesk && showPrompt && !isShredding && !isDestructionActive && (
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

      {isShredding && !isDestructionActive && (
        <GuitarHeroGame
          initialPose={restingPose}
          getRestingPose={measureRestingPose}
          onClose={handleCloseGame}
        />
      )}
    </>
  );
}
