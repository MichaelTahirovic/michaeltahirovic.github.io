"use client";

import { useEffect, useRef, useState } from "react";
import { useCutoutSrc } from "./cutoutImage";
import { useDestruction } from "./destructionMode";
import {
  createSplicedGifPlayer,
  type GifFramePlayer,
  type SplicedGifSlices,
} from "./gifFramePlayer";
import { useRoomLighting } from "./roomLighting";

type FanSpeed = 1 | 2 | 4 | 8 | 16;

const BIG_FAN_SRC = "/media/desk/bigfan.gif";
const BIG_FAN_SLICES: SplicedGifSlices = {
  width: 213,
  topStartY: 64,
  topHeight: 214,
  bottomStartY: 434,
  bottomHeight: 50,
};
const SPLICED_WIDTH = BIG_FAN_SLICES.width;
const SPLICED_HEIGHT = BIG_FAN_SLICES.topHeight + BIG_FAN_SLICES.bottomHeight;

const FAN_STAGE1_OPTS = {
  mode: "all-white" as const,
  splice: {
    topStartRatio: 0.128,
    topEndRatio: 0.558,
    bottomStartRatio: 0.872,
    bottomEndRatio: 0.972,
  },
};
const FAN_STAGE2_OPTS = { mode: "all-white" as const };

export default function DeskFan() {
  const { isPowerBarOn, isZoomedOut } = useRoomLighting();
  const { isActive: isDestructionActive, stages, hitCounts, hitObject } =
    useDestruction();

  const [isFanOn, setIsFanOn] = useState(true);
  const [speed, setSpeed] = useState<FanSpeed>(1);
  const [isReady, setIsReady] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const buckleRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<GifFramePlayer | null>(null);
  const didStartLoadRef = useRef(false);
  const frameFloatRef = useRef(0);
  const lastRenderedFrameRef = useRef(-1);

  const fanStage = stages.fan;
  const stage1Cutout = useCutoutSrc(
    fanStage === 1 ? "/media/desk/Stage%201/stage1fan.jpeg" : null,
    FAN_STAGE1_OPTS
  );
  const stage2Cutout = useCutoutSrc(
    fanStage === 2 ? "/media/desk/Stage%202/stage2fan.jpeg" : null,
    FAN_STAGE2_OPTS
  );

  const isEffectivelyOn = isPowerBarOn && isFanOn && fanStage === 0;
  const canUseButtons = isZoomedOut && isPowerBarOn && !isDestructionActive && fanStage === 0;
  const canSmash = isDestructionActive && isZoomedOut;

  useEffect(() => {
    if (!canSmash || hitCounts.fan <= 0) return;
    const el = buckleRef.current;
    if (!el) return;
    el.classList.remove("destruction-buckle");
    void el.offsetWidth;
    el.classList.add("destruction-buckle");
  }, [hitCounts.fan, canSmash]);

  // Lazy-load bigfan.gif once the user zooms out to the desk
  useEffect(() => {
    if (!isZoomedOut || didStartLoadRef.current) return;
    didStartLoadRef.current = true;
    const controller = new AbortController();

    void (async () => {
      try {
        const player = await createSplicedGifPlayer(
          BIG_FAN_SRC,
          BIG_FAN_SLICES,
          controller.signal
        );
        if (controller.signal.aborted) {
          player.dispose();
          return;
        }
        playerRef.current = player;
        const ctx = canvasRef.current?.getContext("2d");
        if (ctx) {
          await player.renderFrame(0, ctx);
          lastRenderedFrameRef.current = 0;
        }
        if (!controller.signal.aborted) {
          setIsReady(true);
        }
      } catch {
        didStartLoadRef.current = false;
      }
    })();

    return () => {
      controller.abort();
    };
  }, [isZoomedOut]);

  useEffect(() => {
    return () => {
      playerRef.current?.dispose();
      playerRef.current = null;
    };
  }, []);

  // Speed-controlled animation loop (freezes on current frame when off, damaged, or power bar cut)
  useEffect(() => {
    if (!isReady || !isZoomedOut || !isEffectivelyOn) return;
    const player = playerRef.current;
    const ctx = canvasRef.current?.getContext("2d");
    if (!player || !ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let inFlight = false;
    let cancelled = false;

    const step = (now: number) => {
      if (cancelled) return;
      const dtMs = Math.min(100, Math.max(0, now - lastTime));
      lastTime = now;

      frameFloatRef.current =
        (frameFloatRef.current + (dtMs / player.frameDelayMs) * speed) %
        player.frameCount;
      const targetFrame = Math.floor(frameFloatRef.current);

      if (targetFrame !== lastRenderedFrameRef.current && !inFlight) {
        inFlight = true;
        const result = player.renderFrame(targetFrame, ctx);
        if (result instanceof Promise) {
          void result
            .then(() => {
              lastRenderedFrameRef.current = targetFrame;
            })
            .catch(() => {})
            .finally(() => {
              inFlight = false;
            });
        } else {
          lastRenderedFrameRef.current = targetFrame;
          inFlight = false;
        }
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [isReady, isZoomedOut, isEffectivelyOn, speed]);

  // Re-render last frame onto canvas when repairing back to Stage 0
  useEffect(() => {
    if (fanStage !== 0 || !isReady) return;
    const player = playerRef.current;
    const ctx = canvasRef.current?.getContext("2d");
    if (!player || !ctx) return;
    const frameIdx = Math.max(0, lastRenderedFrameRef.current);
    void player.renderFrame(frameIdx, ctx);
  }, [fanStage, isReady]);

  const handleSpeedUp = () => {
    if (!canUseButtons) return;
    if (!isFanOn) {
      setIsFanOn(true);
      setSpeed(1);
    } else {
      setSpeed((s) => (s < 16 ? ((s * 2) as FanSpeed) : 16));
    }
  };

  const handleResetSpeed = () => {
    if (!canUseButtons) return;
    setIsFanOn(true);
    setSpeed(1);
  };

  const handleTogglePower = () => {
    if (!canUseButtons) return;
    setIsFanOn((prev) => !prev);
  };

  const buttonInteractionClass =
    !isZoomedOut || isDestructionActive || fanStage > 0
      ? "pointer-events-none"
      : isPowerBarOn
      ? "pointer-events-auto cursor-pointer hover:bg-white/20 active:bg-black/25"
      : "pointer-events-auto cursor-not-allowed";

  const showDamagedStage1 = fanStage === 1 && stage1Cutout;
  const showDamagedStage2 = fanStage === 2 && stage2Cutout;

  return (
    <div
      className={`absolute -translate-y-full select-none pointer-events-none ${
        fanStage === 2
          ? "top-[calc(54%+min(17.5vw,22.5vh))] left-[89%] w-[26%] aspect-[3/4]"
          : "top-[calc(51%+min(16vw,20.5vh))] left-[91%] w-[23%] aspect-[213/264]"
      }`}
    >
      <div
        ref={buckleRef}
        className="relative w-full h-full"
      >
        <canvas
          ref={canvasRef}
          width={SPLICED_WIDTH}
          height={SPLICED_HEIGHT}
          aria-label="Desk fan"
          className={`block w-full h-full object-contain pointer-events-none select-none ${
            showDamagedStage1 || showDamagedStage2 ? "hidden" : ""
          }`}
        />

        {showDamagedStage1 && (
          <img
            src={stage1Cutout}
            alt="Damaged desk fan"
            draggable={false}
            className="block w-full h-full object-contain pointer-events-none select-none"
          />
        )}

        {showDamagedStage2 && (
          <img
            src={stage2Cutout}
            alt="Destroyed desk fan"
            draggable={false}
            className="block w-full h-full object-contain pointer-events-none select-none translate-y-[6%]"
          />
        )}

        {/* Darken baked-in red indicator LEDs when the fan or power bar is off */}
        {!isEffectivelyOn && fanStage === 0 && (
          <div
            aria-hidden="true"
            className="absolute left-[47.4%] top-[58.3%] w-[5.6%] h-[6.9%] bg-[#19191d]/82 rounded-[2px] pointer-events-none"
          />
        )}
      </div>

      {/* Normal mode 3 fan buttons */}
      {!isDestructionActive && fanStage === 0 && (
        <>
          <button
            type="button"
            disabled={!canUseButtons}
            onClick={(e) => {
              e.stopPropagation();
              handleSpeedUp();
            }}
            aria-label="Double fan speed (up to 16x)"
            title={
              !isPowerBarOn
                ? "Power bar is off"
                : isFanOn
                ? `Double fan speed (current: ${speed}x)`
                : "Turn fan on (1x)"
            }
            className={`absolute left-[44%] top-[57.4%] w-[12%] h-[2.9%] rounded-[2px] focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-200/80 ${buttonInteractionClass}`}
          />
          <button
            type="button"
            disabled={!canUseButtons}
            onClick={(e) => {
              e.stopPropagation();
              handleResetSpeed();
            }}
            aria-label="Reset fan speed to normal (1x)"
            title={!isPowerBarOn ? "Power bar is off" : "Reset fan speed to 1x"}
            className={`absolute left-[44%] top-[60.3%] w-[12%] h-[2.7%] rounded-[2px] focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-200/80 ${buttonInteractionClass}`}
          />
          <button
            type="button"
            disabled={!canUseButtons}
            onClick={(e) => {
              e.stopPropagation();
              handleTogglePower();
            }}
            aria-label={isEffectivelyOn ? "Turn desk fan off" : "Turn desk fan on"}
            title={
              !isPowerBarOn
                ? "Power bar is off"
                : isEffectivelyOn
                ? "Stop fan"
                : "Start fan"
            }
            className={`absolute left-[44%] top-[63.0%] w-[12%] h-[2.9%] rounded-[2px] focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-200/80 ${buttonInteractionClass}`}
          />
        </>
      )}

      {/* Destruction mode smash hitbox */}
      {canSmash && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            hitObject("fan", e.clientX, e.clientY);
          }}
          aria-label="Smash desk fan"
          className={`absolute z-10 bg-transparent border-0 p-0 pointer-events-auto cursor-pointer focus:outline-none ${
            fanStage === 2
              ? "left-[6%] top-[28%] w-[88%] h-[68%]"
              : "left-[16%] top-[4%] w-[68%] h-[92%]"
          }`}
        />
      )}
    </div>
  );
}
