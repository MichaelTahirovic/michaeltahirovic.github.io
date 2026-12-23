"use client";

import { useEffect, useRef, useState } from "react";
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

export default function DeskFan() {
  const { isPowerBarOn, isZoomedOut } = useRoomLighting();
  const [isFanOn, setIsFanOn] = useState(true);
  const [speed, setSpeed] = useState<FanSpeed>(1);
  const [isReady, setIsReady] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playerRef = useRef<GifFramePlayer | null>(null);
  const didStartLoadRef = useRef(false);
  const frameFloatRef = useRef(0);
  const lastRenderedFrameRef = useRef(-1);

  const isEffectivelyOn = isPowerBarOn && isFanOn;
  const isInteractive = isZoomedOut && isPowerBarOn;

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

  // Speed-controlled animation loop (freezes on current frame when off or power bar cut)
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

  const handleSpeedUp = () => {
    if (!isPowerBarOn) return;
    if (!isFanOn) {
      setIsFanOn(true);
      setSpeed(1);
    } else {
      setSpeed((s) => (s < 16 ? ((s * 2) as FanSpeed) : 16));
    }
  };

  const handleResetSpeed = () => {
    if (!isPowerBarOn) return;
    setIsFanOn(true);
    setSpeed(1);
  };

  const handleTogglePower = () => {
    if (!isPowerBarOn) return;
    setIsFanOn((prev) => !prev);
  };

  const buttonInteractionClass = !isZoomedOut
    ? "pointer-events-none"
    : isPowerBarOn
    ? "pointer-events-auto cursor-pointer hover:bg-white/20 active:bg-black/25"
    : "pointer-events-auto cursor-not-allowed";

  return (
    <div className="absolute top-[calc(55%+min(15.5vw,20vh))] -translate-y-full left-[93%] w-[25%] aspect-[213/264] select-none pointer-events-none">
      <canvas
        ref={canvasRef}
        width={SPLICED_WIDTH}
        height={SPLICED_HEIGHT}
        aria-label="Desk fan"
        className="block w-full h-full object-contain pointer-events-none select-none"
      />

      {/* Darken baked-in red indicator LEDs when the fan or power bar is off */}
      {!isEffectivelyOn && (
        <div
          aria-hidden="true"
          className="absolute left-[47.4%] top-[58.3%] w-[5.6%] h-[6.9%] bg-[#19191d]/82 rounded-[2px] pointer-events-none"
        />
      )}

      {/* Top button: double fan speed (up to 8x) */}
      <button
        type="button"
        disabled={!isInteractive}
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

      {/* Middle button: reset fan speed to normal (1x) */}
      <button
        type="button"
        disabled={!isInteractive}
        onClick={(e) => {
          e.stopPropagation();
          handleResetSpeed();
        }}
        aria-label="Reset fan speed to normal (1x)"
        title={
          !isPowerBarOn ? "Power bar is off" : "Reset fan speed to 1x"
        }
        className={`absolute left-[44%] top-[60.3%] w-[12%] h-[2.7%] rounded-[2px] focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-200/80 ${buttonInteractionClass}`}
      />

      {/* Bottom button: power toggle (stop/start the fan) */}
      <button
        type="button"
        disabled={!isInteractive}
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
    </div>
  );
}
