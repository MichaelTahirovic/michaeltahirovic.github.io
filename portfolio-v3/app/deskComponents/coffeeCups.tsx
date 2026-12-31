"use client";

import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { triggerMichaelAiEvent } from "@/app/_computerScreen/utils/michaelAiStore";
import { useDestruction } from "./destructionMode";
import { useRoomLighting } from "./roomLighting";

const BREAK_CHANCE = 0.25;
const CLINK_SFX_SRC =
  "/soundEffects/freesound_community-ceramic-plate-set-down-71330.mp3";
const BREAK_SFX_SRC =
  "/soundEffects/freesound_community-breaking-ceramic-tile-71248.mp3";
const CLINK_DURATION_MS = 1000;
const CLINK_EFFECT_STARTS = [
  0.05, 2.2, 3.9, 6.0, 8.8, 10.5, 12.1, 15.4, 18.1, 20.6, 22.4, 24.3,
];
const BREAK_START_SEC = 0.88;
const BREAK_DURATION_MS = 1770;

export default function CoffeeCups() {
  const { isZoomedOut } = useRoomLighting();
  const {
    isActive: isDestructionActive,
    stages,
    hitCounts,
    hitObject,
    notifyMugsBroken,
  } = useDestruction();

  const [isBroken, setIsBroken] = useState(false);
  const [shakeCount, setShakeCount] = useState(0);

  const clinkAudioRef = useRef<HTMLAudioElement | null>(null);
  const breakAudioRef = useRef<HTMLAudioElement | null>(null);
  const clinkStopTimerRef = useRef<number | null>(null);
  const breakStopTimerRef = useRef<number | null>(null);
  const lastClinkIndexRef = useRef<number>(-1);

  const stopClinkAudio = () => {
    if (clinkStopTimerRef.current !== null) {
      window.clearTimeout(clinkStopTimerRef.current);
      clinkStopTimerRef.current = null;
    }
    clinkAudioRef.current?.pause();
  };

  const stopBreakAudio = () => {
    if (breakStopTimerRef.current !== null) {
      window.clearTimeout(breakStopTimerRef.current);
      breakStopTimerRef.current = null;
    }
    breakAudioRef.current?.pause();
  };

  const playAudioSegment = (
    audioRef: MutableRefObject<HTMLAudioElement | null>,
    src: string,
    startSec: number,
    durationMs: number,
    stopTimerRef: MutableRefObject<number | null>,
    volume: number
  ) => {
    let audio = audioRef.current;
    if (!audio) {
      audio = new Audio(src);
      audio.preload = "auto";
      audioRef.current = audio;
    }

    if (stopTimerRef.current !== null) {
      window.clearTimeout(stopTimerRef.current);
      stopTimerRef.current = null;
    }

    audio.volume = volume;
    const seek = () => {
      try {
        audio.currentTime = startSec;
      } catch {
        // Ignore if metadata is not yet loaded
      }
    };

    if (audio.readyState >= 1) {
      seek();
    } else {
      audio.addEventListener("loadedmetadata", seek, { once: true });
    }

    const playPromise = audio.play();
    if (playPromise) {
      void playPromise.then(
        () => {
          if (audio.currentTime < startSec - 0.05) {
            seek();
          }
        },
        () => {}
      );
    }

    stopTimerRef.current = window.setTimeout(() => {
      stopTimerRef.current = null;
      audio.pause();
    }, durationMs);
  };

  useEffect(() => {
    if (isZoomedOut) {
      if (!clinkAudioRef.current) {
        const audio = new Audio(CLINK_SFX_SRC);
        audio.preload = "auto";
        clinkAudioRef.current = audio;
      }
      if (!breakAudioRef.current) {
        const audio = new Audio(BREAK_SFX_SRC);
        audio.preload = "auto";
        breakAudioRef.current = audio;
      }
    } else {
      stopClinkAudio();
      stopBreakAudio();
    }
  }, [isZoomedOut]);

  useEffect(() => {
    return () => {
      stopClinkAudio();
      stopBreakAudio();
    };
  }, []);

  useEffect(() => {
    if (isBroken) {
      notifyMugsBroken();
    }
  }, [isBroken, notifyMugsBroken]);

  const showBroken = isBroken || stages.mugs >= 1;
  const canSmash = isDestructionActive && isZoomedOut;

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!isZoomedOut) return;

    if (isDestructionActive) {
      hitObject("mugs", e.clientX, e.clientY);
      return;
    }

    if (showBroken) return;

    if (Math.random() < BREAK_CHANCE) {
      stopClinkAudio();
      setIsBroken(true);
      setShakeCount(0);
      notifyMugsBroken();
      triggerMichaelAiEvent("secret-mug-break");
      playAudioSegment(
        breakAudioRef,
        BREAK_SFX_SRC,
        BREAK_START_SEC,
        BREAK_DURATION_MS,
        breakStopTimerRef,
        0.8
      );
    } else {
      let idx = Math.floor(Math.random() * CLINK_EFFECT_STARTS.length);
      if (idx === lastClinkIndexRef.current && CLINK_EFFECT_STARTS.length > 1) {
        idx = (idx + 1) % CLINK_EFFECT_STARTS.length;
      }
      lastClinkIndexRef.current = idx;
      playAudioSegment(
        clinkAudioRef,
        CLINK_SFX_SRC,
        CLINK_EFFECT_STARTS[idx],
        CLINK_DURATION_MS,
        clinkStopTimerRef,
        0.7
      );
      setShakeCount((c) => c + 1);
      triggerMichaelAiEvent("mug-clink");
    }
  };

  if (showBroken) {
    return (
      <div className="absolute top-[calc(60%+min(20.8vw,26.8vh))] -translate-y-full left-[101%] w-[23%] pointer-events-none select-none">
        <div
          key={hitCounts.mugs}
          className={
            canSmash && hitCounts.mugs > 0 ? "destruction-buckle" : ""
          }
        >
          <svg
            viewBox="0 0 240 80"
            aria-hidden="true"
            className="coffee-puddle-spread absolute left-[-16%] top-[64%] w-[124%] h-[32%] pointer-events-none select-none"
          >
            <defs>
              <radialGradient id="coffee-puddle-grad" cx="52%" cy="46%" r="54%">
                <stop offset="0%" stopColor="#2c1306" stopOpacity="0.72" />
                <stop offset="58%" stopColor="#4a240e" stopOpacity="0.56" />
                <stop offset="88%" stopColor="#5c2f14" stopOpacity="0.42" />
                <stop offset="100%" stopColor="#3b1b0a" stopOpacity="0.28" />
              </radialGradient>
            </defs>
            <path
              d="M 28 45 C 16 37, 30 23, 62 21 C 84 19, 98 11, 132 13 C 166 15, 198 20, 214 33 C 228 44, 216 58, 190 61 C 166 64, 152 72, 118 70 C 86 68, 72 60, 48 59 C 34 58, 36 50, 28 45 Z"
              fill="url(#coffee-puddle-grad)"
            />
            <ellipse
              cx="22"
              cy="56"
              rx="11"
              ry="4.2"
              transform="rotate(-8 22 56)"
              fill="#46220d"
              fillOpacity="0.5"
            />
            <ellipse
              cx="222"
              cy="54"
              rx="8.5"
              ry="3.4"
              transform="rotate(10 222 54)"
              fill="#46220d"
              fillOpacity="0.5"
            />
            <ellipse
              cx="78"
              cy="72"
              rx="9"
              ry="3.2"
              fill="#46220d"
              fillOpacity="0.5"
            />
            <ellipse
              cx="126"
              cy="40"
              rx="54"
              ry="16"
              fill="#230e04"
              fillOpacity="0.34"
            />
            <path
              d="M 68 30 C 96 22, 144 21, 178 29"
              fill="none"
              stroke="#f5d5b0"
              strokeOpacity="0.14"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
          <img
            src="/media/desk/brokenmug.png"
            alt="Broken coffee mug"
            draggable={false}
            decoding="async"
            className="relative z-10 block w-full h-auto object-contain pointer-events-none select-none"
          />
        </div>
        {canSmash && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              hitObject("mugs", e.clientX, e.clientY);
            }}
            aria-label="Smash broken mug"
            className="absolute inset-0 z-20 bg-transparent border-0 p-0 pointer-events-auto cursor-pointer focus:outline-none"
          />
        )}
      </div>
    );
  }

  return (
    <div
      role="button"
      tabIndex={isZoomedOut ? 0 : -1}
      aria-label={canSmash ? "Smash coffee cups" : "Coffee cups"}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          if (isDestructionActive) {
            const rect = e.currentTarget.getBoundingClientRect();
            hitObject(
              "mugs",
              rect.left + rect.width / 2,
              rect.top + rect.height / 2
            );
          } else {
            handleClick(e as unknown as React.MouseEvent<HTMLDivElement>);
          }
        }
      }}
      className={`absolute top-[calc(60%+min(19vw,24.5vh))] -translate-y-full left-[105%] w-[17%] select-none ${
        isZoomedOut
          ? "pointer-events-auto cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/80"
          : "pointer-events-none"
      }`}
    >
      <div
        key={canSmash ? hitCounts.mugs : shakeCount}
        className={
          canSmash
            ? hitCounts.mugs > 0
              ? "destruction-buckle"
              : ""
            : shakeCount > 0
            ? "coffee-cups-shake"
            : ""
        }
      >
        <img
          src="/media/desk/coffeecups.png"
          alt="Coffee cups"
          draggable={false}
          decoding="async"
          className="block w-full h-auto object-contain pointer-events-none select-none"
        />
      </div>
    </div>
  );
}
