"use client";

import { useEffect, useRef, useState } from "react";
import { triggerMichaelAiEvent } from "@/app/_computerScreen/utils/michaelAiStore";
import {
  playRetroUiSound,
  preloadRetroUiSound,
} from "@/app/_computerScreen/utils/retroSpeakerAudio";

const SQUIRREL_IMG_SRC = "/media/osScreen/squirrel.png";
const VINYL_IMG_SRC = "/media/osScreen/vinyl.png";
const SQUIRREL_SFX_SRC = "/soundEffects/freesound_community-squirrel-89831.mp3";
const SQUIRREL_SFX_VOLUME = 0.4;
const COIN_SFX_SRC = "/soundEffects/krnbeatz-8-bit-retro-coin-584191.mp3";
const COIN_SFX_VOLUME = 0.7;
const TOSS_TOTAL_MS = 1420;

type EasterEggPhase = "idle" | "tossing" | "vinyl-ready" | "collected";

interface TreeSquirrelEasterEggProps {
  isEnabled: boolean;
  isUnlocked: boolean;
  onUnlockHiddenMusic: () => void;
  onVinylCollected?: () => void;
}

export default function TreeSquirrelEasterEgg({
  isEnabled,
  isUnlocked,
  onUnlockHiddenMusic,
  onVinylCollected,
}: TreeSquirrelEasterEggProps) {
  const [phase, setPhase] = useState<EasterEggPhase>(() =>
    isUnlocked ? "collected" : "idle"
  );
  const tossTimerRef = useRef<number | null>(null);

  const clearTossTimer = () => {
    if (tossTimerRef.current !== null) {
      window.clearTimeout(tossTimerRef.current);
      tossTimerRef.current = null;
    }
  };

  useEffect(() => {
    preloadRetroUiSound(SQUIRREL_SFX_SRC);
    preloadRetroUiSound(COIN_SFX_SRC);
    return () => {
      clearTossTimer();
    };
  }, []);

  const handleTreeHoleClick = () => {
    if (!isEnabled || phase === "tossing") return;

    playRetroUiSound(SQUIRREL_SFX_SRC, SQUIRREL_SFX_VOLUME);

    if (isUnlocked || phase === "vinyl-ready" || phase === "collected") {
      triggerMichaelAiEvent("secret-tree-repeat");
      return;
    }

    clearTossTimer();
    setPhase("tossing");
    triggerMichaelAiEvent("secret-tree-squirrel");
    tossTimerRef.current = window.setTimeout(() => {
      tossTimerRef.current = null;
      setPhase("vinyl-ready");
    }, TOSS_TOTAL_MS);
  };

  const handleCollectVinyl = () => {
    if (!isEnabled) return;
    clearTossTimer();
    setPhase("collected");
    playRetroUiSound(COIN_SFX_SRC, COIN_SFX_VOLUME);
    onUnlockHiddenMusic();
    onVinylCollected?.();
    triggerMichaelAiEvent("secret-vinyl-found");
  };

  const showSquirrel = !isUnlocked && phase === "tossing";
  const showVinyl =
    !isUnlocked && (phase === "tossing" || phase === "vinyl-ready");

  return (
    <div className="absolute inset-0 z-[2] pointer-events-none select-none overflow-hidden">
      {/* Tree hole hitbox aligned with the dark brown hollow on the right tree (no hover pointer cursor) */}
      <div
        aria-label="Tree hole"
        data-no-pointer-cursor="true"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          handleTreeHoleClick();
        }}
        className={`absolute left-[82.81%] top-[45.28%] -translate-x-1/2 -translate-y-1/2 w-[3.8%] h-[6.6%] min-w-[22px] min-h-[22px] rounded-full bg-transparent border-0 p-0 cursor-default focus:outline-none ${
          isEnabled ? "pointer-events-auto" : "pointer-events-none"
        }`}
      />

      {/* Squirrel emerging from the hole to toss the vinyl, then retreating */}
      {showSquirrel && (
        <div
          aria-hidden="true"
          className="absolute left-[82.81%] top-[45.28%] -translate-x-1/2 -translate-y-1/2 w-[7.5%] min-w-[52px] max-w-[92px] aspect-square pointer-events-none"
        >
          <div className="w-full h-full tree-squirrel-peek">
            <img
              src={SQUIRREL_IMG_SRC}
              alt=""
              draggable={false}
              className="w-full h-full object-contain -scale-x-100 drop-shadow-[0_4px_6px_rgba(0,0,0,0.45)] pointer-events-none select-none"
            />
          </div>
        </div>
      )}

      {/* Collectible vinyl tossed from the tree hole onto the grass */}
      {showVinyl && (
        <button
          type="button"
          aria-label="Collect hidden vinyl record"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            handleCollectVinyl();
          }}
          className={`absolute w-[6.2%] min-w-[44px] max-w-[76px] aspect-square rounded-full bg-transparent border-0 p-0 focus:outline-none ${
            phase === "tossing"
              ? "tree-vinyl-toss"
              : "left-[69%] top-[76%] -translate-x-1/2 -translate-y-1/2 transition-transform duration-150 hover:scale-110"
          } ${
            isEnabled ? "pointer-events-auto cursor-pointer" : "pointer-events-none"
          }`}
        >
          <img
            src={VINYL_IMG_SRC}
            alt="Hidden vinyl record"
            draggable={false}
            className="w-full h-full object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.5)] pointer-events-none select-none"
          />
        </button>
      )}
    </div>
  );
}
