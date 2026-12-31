"use client";

import {
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { triggerMichaelAiEvent } from "@/app/_computerScreen/utils/michaelAiStore";
import {
  getDeskSpeakerControls,
  resumeRetroSpeakerContext,
  setDeskSpeakerGrain,
  setDeskSpeakerVolume,
} from "@/app/_computerScreen/utils/retroSpeakerAudio";
import { useCutoutSrc } from "./cutoutImage";
import { useDestruction } from "./destructionMode";

const SPEAKER_CUTOUT_OPTS = { mode: "border" as const };
const DIAL_DRAG_RANGE_PX = 120;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

type DialKind = "grain" | "volume";

const LEFT_SPEAKER_SRCS: Record<0 | 1 | 2, string> = {
  0: "/media/desk/leftspeaker.png",
  1: "/media/desk/Stage%201/stage1leftspeaker.jpeg",
  2: "/media/desk/Stage%202/stage2leftspeaker.jpeg",
};

const RIGHT_SPEAKER_SRCS: Record<0 | 1 | 2, string> = {
  0: "/media/desk/rightspeaker.png",
  1: "/media/desk/Stage%201/stage1rightspeaker.jpeg",
  2: "/media/desk/Stage%202/stage2rightspeaker.jpeg",
};

export default function DeskSpeakers() {
  const { isActive, isZoomedOut, stages, hitCounts, hitObject } =
    useDestruction();

  const [grain, setGrain] = useState(() => getDeskSpeakerControls().grain);
  const [volume, setVolume] = useState(() => getDeskSpeakerControls().volume);
  const [activeDial, setActiveDial] = useState<DialKind | null>(null);
  const [hoveredDial, setHoveredDial] = useState<DialKind | null>(null);
  const dragRef = useRef<{
    dial: DialKind;
    pointerId: number;
    startX: number;
    startY: number;
    startValue: number;
  } | null>(null);

  const leftStage = stages.leftspeaker;
  const rightStage = stages.rightspeaker;

  const leftCutout = useCutoutSrc(
    leftStage > 0 ? LEFT_SPEAKER_SRCS[leftStage] : null,
    SPEAKER_CUTOUT_OPTS
  );
  const rightCutout = useCutoutSrc(
    rightStage > 0 ? RIGHT_SPEAKER_SRCS[rightStage] : null,
    SPEAKER_CUTOUT_OPTS
  );

  const leftSrc = leftStage > 0 ? leftCutout ?? LEFT_SPEAKER_SRCS[0] : LEFT_SPEAKER_SRCS[0];
  const rightSrc =
    rightStage > 0 ? rightCutout ?? RIGHT_SPEAKER_SRCS[0] : RIGHT_SPEAKER_SRCS[0];

  const canSmash = isActive && isZoomedOut;
  const canUseDials = isZoomedOut && !isActive && leftStage === 0;

  const applyDialValue = (dial: DialKind, nextValue: number) => {
    const clamped = clamp01(nextValue);
    if (dial === "grain") {
      setGrain(clamped);
      setDeskSpeakerGrain(clamped);
    } else {
      setVolume(clamped);
      setDeskSpeakerVolume(clamped);
    }
  };

  const handleDialPointerDown =
    (dial: DialKind) => (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!canUseDials) return;
      e.stopPropagation();
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      resumeRetroSpeakerContext();
      dragRef.current = {
        dial,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        startValue: dial === "grain" ? grain : volume,
      };
      setActiveDial(dial);
    };

  const handleDialPointerMove =
    (dial: DialKind) => (e: ReactPointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.dial !== dial || drag.pointerId !== e.pointerId) return;
      e.stopPropagation();
      // Combined up/right increases, down/left decreases
      const deltaPx = e.clientX - drag.startX + (drag.startY - e.clientY);
      applyDialValue(dial, drag.startValue + deltaPx / DIAL_DRAG_RANGE_PX);
    };

  const handleDialPointerEnd =
    (dial: DialKind) => (e: ReactPointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.dial !== dial || drag.pointerId !== e.pointerId) return;
      e.stopPropagation();
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore if capture was already lost
      }
      dragRef.current = null;
      setActiveDial(null);
      triggerMichaelAiEvent("speaker-dial", { dial });
    };

  const handleDialKeyDown =
    (dial: DialKind) => (e: ReactKeyboardEvent<HTMLDivElement>) => {
      if (!canUseDials) return;
      const current = dial === "grain" ? grain : volume;
      if (e.key === "ArrowUp" || e.key === "ArrowRight") {
        e.preventDefault();
        e.stopPropagation();
        resumeRetroSpeakerContext();
        applyDialValue(dial, current + 0.05);
      } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
        e.preventDefault();
        e.stopPropagation();
        resumeRetroSpeakerContext();
        applyDialValue(dial, current - 0.05);
      }
    };

  const renderDial = (
    dial: DialKind,
    label: string,
    shortLabel: string,
    posClass: string,
    value: number
  ) => {
    const pct = Math.round(value * 100);
    const angle = -135 + value * 270;
    const isDragging = activeDial === dial;

    return (
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-valuetext={`${pct}%`}

        onPointerDown={handleDialPointerDown(dial)}
        onPointerMove={handleDialPointerMove(dial)}
        onPointerUp={handleDialPointerEnd(dial)}
        onPointerCancel={handleDialPointerEnd(dial)}
        onKeyDown={handleDialKeyDown(dial)}
        className={`absolute ${posClass} z-20 rounded-full pointer-events-auto touch-none select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/80 ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >

        {/* Rotating indicator tick showing current knob angle */}
        <div
          aria-hidden="true"
          style={{ transform: `rotate(${angle}deg)` }}
          className="pointer-events-none absolute inset-0 rounded-full"
        >
          <span className="absolute left-1/2 top-[10%] -translate-x-1/2 w-[14%] h-[28%] rounded-full bg-zinc-900/85 ring-1 ring-white/55 shadow-[0_1px_1px_rgba(0,0,0,0.6)]" />
        </div>

      </div>
    );
  };

  return (
    <>
      <div className="absolute top-[calc(50%+min(17vw,22vh))] -translate-y-full left-[9%] z-[8] w-[13.5%] pointer-events-none select-none">
        <div
          key={hitCounts.leftspeaker}
          className={
            canSmash && hitCounts.leftspeaker > 0 ? "destruction-buckle" : ""
          }
        >
          <img
            src={leftSrc}
            alt=""
            aria-hidden="true"
            draggable={false}
            decoding="async"
            className="block w-full h-auto object-contain pointer-events-none select-none"
          />
        </div>
        {canUseDials && (
          <>
            {renderDial(
              "grain",
              "Desk speaker grain",
              "GRAIN",
              "left-[32.2%] top-[81.5%] w-[17%] aspect-square -translate-x-1/2 -translate-y-1/2",
              grain
            )}
            {renderDial(
              "volume",
              "Desk speaker volume",
              "VOL",
              "left-[70.2%] top-[81.5%] w-[17%] aspect-square -translate-x-1/2 -translate-y-1/2",
              volume
            )}
          </>
        )}
        {canSmash && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              hitObject("leftspeaker", e.clientX, e.clientY);
            }}
            aria-label="Smash left speaker"
            className="absolute inset-0 z-10 bg-transparent border-0 p-0 pointer-events-auto cursor-pointer focus:outline-none"
          />
        )}
      </div>

      <div className="absolute top-[calc(50%+min(17vw,22vh))] -translate-y-full left-[76%] z-[8] w-[13.2%] pointer-events-none select-none">
        <div
          key={hitCounts.rightspeaker}
          className={
            canSmash && hitCounts.rightspeaker > 0 ? "destruction-buckle" : ""
          }
        >
          <img
            src={rightSrc}
            alt=""
            aria-hidden="true"
            draggable={false}
            decoding="async"
            className="block w-full h-auto object-contain pointer-events-none select-none"
          />
        </div>
        {canSmash && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              hitObject("rightspeaker", e.clientX, e.clientY);
            }}
            aria-label="Smash right speaker"
            className="absolute inset-0 z-10 bg-transparent border-0 p-0 pointer-events-auto cursor-pointer focus:outline-none"
          />
        )}
      </div>
    </>
  );
}
