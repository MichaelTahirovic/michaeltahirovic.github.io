"use client";

import { useEffect, useRef, useState } from "react";

export type TvSnowPhase = "idle" | "in" | "out";

const SNOW_WIDTH = 240;
const SNOW_HEIGHT = 180;
const FRAME_INTERVAL_MS = 1000 / 30;
const STATIC_SFX_SRC = "/soundEffects/alex_jauk-static-noise-194184.mp3";
const STATIC_TARGET_VOLUME = 0.2;
const FADE_IN_MS = 400;
const FADE_OUT_MS = 650;

/** Full-screen analog CRT TV snow overlay animated during zoom-out transitions. */
export default function TvSnow({ phase }: { phase: TvSnowPhase }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const volumeRafRef = useRef<number>(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      if (volumeRafRef.current) {
        window.cancelAnimationFrame(volumeRafRef.current);
      }
      audio?.pause();
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (volumeRafRef.current) {
      window.cancelAnimationFrame(volumeRafRef.current);
      volumeRafRef.current = 0;
    }

    const fadeVolume = (
      from: number,
      to: number,
      durationMs: number,
      onDone?: () => void
    ) => {
      const startTime = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / durationMs);
        const nextVol = from + (to - from) * t;
        audio.volume = Math.min(1, Math.max(0, nextVol));
        if (t < 1) {
          volumeRafRef.current = window.requestAnimationFrame(step);
        } else {
          volumeRafRef.current = 0;
          onDone?.();
        }
      };
      volumeRafRef.current = window.requestAnimationFrame(step);
    };

    if (phase === "in") {
      try {
        audio.currentTime = 0;
      } catch {
        // Ignore if metadata not yet loaded
      }
      audio.volume = 0;
      void audio.play().catch(() => {});
      fadeVolume(0, STATIC_TARGET_VOLUME, FADE_IN_MS);
    } else if (phase === "out") {
      fadeVolume(audio.volume, 0, FADE_OUT_MS, () => {
        audio.pause();
      });
    } else {
      audio.pause();
      audio.volume = 0;
      try {
        audio.currentTime = 0;
      } catch {
        // Ignore if metadata not yet loaded
      }
    }

    return () => {
      if (volumeRafRef.current) {
        window.cancelAnimationFrame(volumeRafRef.current);
        volumeRafRef.current = 0;
      }
    };
  }, [phase]);

  useEffect(() => {
    if (phase === "in") {
      const rafId = window.requestAnimationFrame(() => {
        setVisible(true);
      });
      return () => window.cancelAnimationFrame(rafId);
    }

    setVisible(false);
  }, [phase]);

  useEffect(() => {
    if (phase === "idle") return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const imageData = ctx.createImageData(SNOW_WIDTH, SNOW_HEIGHT);
    const buf32 = new Uint32Array(imageData.data.buffer);
    let seed = (Date.now() & 0xffffffff) || 0x13579bdf;
    let lastDraw = 0;
    let rafId = 0;

    const drawFrame = (now: number) => {
      rafId = window.requestAnimationFrame(drawFrame);
      if (now - lastDraw < FRAME_INTERVAL_MS) return;
      lastDraw = now;

      // Occasional horizontal static tear band
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      const bandY = Math.abs(seed) % SNOW_HEIGHT;
      const bandHeight = 2 + (Math.abs(seed >> 8) % 6);
      const hasTearBand = (seed & 3) === 0;

      for (let y = 0; y < SNOW_HEIGHT; y++) {
        const inBand = hasTearBand && y >= bandY && y < bandY + bandHeight;
        const rowOffset = y * SNOW_WIDTH;

        for (let x = 0; x < SNOW_WIDTH; x++) {
          seed ^= seed << 13;
          seed ^= seed >>> 17;
          seed ^= seed << 5;

          const base = seed & 0xff;
          const v = inBand ? Math.min(255, base + 95) : base;
          buf32[rowOffset + x] = 0xff000000 | (v << 16) | (v << 8) | v;
        }
      }

      ctx.putImageData(imageData, 0, 0);
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [phase]);

  return (
    <>
      <audio ref={audioRef} src={STATIC_SFX_SRC} preload="auto" loop />
      {phase !== "idle" && (
        <div
          aria-hidden="true"
          className={`pointer-events-none select-none absolute inset-0 z-[9999] bg-black transition-opacity ease-in-out ${
            phase === "out" ? "duration-[650ms]" : "duration-[400ms]"
          } ${visible ? "opacity-100" : "opacity-0"}`}
        >
          <canvas
            ref={canvasRef}
            width={SNOW_WIDTH}
            height={SNOW_HEIGHT}
            className="w-full h-full [image-rendering:pixelated]"
          />
        </div>
      )}
    </>
  );
}
