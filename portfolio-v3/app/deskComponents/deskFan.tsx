"use client";

import { useEffect, useRef, useState } from "react";
import { triggerMichaelAiEvent } from "@/app/_computerScreen/utils/michaelAiStore";
import { useCutoutSrc } from "./cutoutImage";
import { useDestruction } from "./destructionMode";
import {
  createSplicedGifPlayer,
  type GifFramePlayer,
  type SplicedGifSlices,
} from "./gifFramePlayer";
import { useRoomLighting } from "./roomLighting";

type FanSpeed = 1 | 2 | 4 | 8 | 16;
type FanFlightPhase = "idle" | "launching" | "airborne" | "falling" | "crashed";

const BIG_FAN_SRC = "/media/desk/bigfan.gif";
const FAN_STAGE2_SRC = "/media/desk/Stage%202/stage2fan.jpeg";
const FAN_AUDIO_SRC = "/soundEffects/subhamita-table-fan-sound-01-318509.mp3";
const WOOD_HIT_SFX_SRC = "/soundEffects/woodHit.mp3";
const METAL_BREAK_ELECTRIC_SFX_SRC = "/soundEffects/metalBreakElectric.mp3";

const FAN_VOLUME = 0.2;
const FAN_LOOP_START_SEC = 0.5;
const FAN_LOOP_END_SEC = 28.5;
const FAN_CLICK_START_SEC = 0.22;
const FAN_CLICK_DURATION_SEC = 0.16;
const FAN_CLICK_GAIN = 0.85;

const FAN_PLAYBACK_RATES: Record<FanSpeed, number> = {
  1: 1.0,
  2: 1.22,
  4: 1.48,
  8: 1.82,
  16: 2.25,
};
const FAN_LAUNCH_PLAYBACK_RATE = 3.6;
const FAN_LAUNCH_GIF_SPEED = 56;
const FAN_LAUNCH_DURATION_MS = 950;
const FAN_AIRBORNE_WAIT_MS = 2000;
const FAN_FALL_DURATION_MS = 420;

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

interface FanAudioState {
  ctx: AudioContext;
  fanGain: GainNode;
  fanBuffer: AudioBuffer | null;
  fanSource: AudioBufferSourceNode | null;
  woodHitBuffer: AudioBuffer | null;
  metalBreakBuffer: AudioBuffer | null;
  loading: boolean;
}

const ensureFanLoopStarted = (
  state: FanAudioState,
  params: { active: boolean; rate: number; launching: boolean },
  isUnmounted: () => boolean,
  applyParams: (
    s: FanAudioState,
    active: boolean,
    rate: number,
    launching: boolean
  ) => void
) => {
  if (state.fanSource || !state.fanBuffer || isUnmounted()) return;
  const source = state.ctx.createBufferSource();
  source.buffer = state.fanBuffer;
  source.loop = true;
  source.loopStart = FAN_LOOP_START_SEC;
  source.loopEnd = Math.min(FAN_LOOP_END_SEC, state.fanBuffer.duration);
  source.playbackRate.value = params.rate;
  source.connect(state.fanGain);
  source.start(0, FAN_LOOP_START_SEC);
  state.fanSource = source;
  applyParams(state, params.active, params.rate, params.launching);
};

const applyFanAudioParams = (
  state: FanAudioState,
  active: boolean,
  rate: number,
  launching: boolean
) => {
  const now = state.ctx.currentTime;
  const gainParam = state.fanGain.gain;
  gainParam.cancelScheduledValues(now);
  gainParam.setValueAtTime(gainParam.value, now);
  gainParam.linearRampToValueAtTime(active ? FAN_VOLUME : 0, now + 0.14);

  if (state.fanSource) {
    const rateParam = state.fanSource.playbackRate;
    rateParam.cancelScheduledValues(now);
    rateParam.setValueAtTime(rateParam.value, now);
    rateParam.linearRampToValueAtTime(rate, now + (launching ? 0.7 : 0.18));
  }
};

export default function DeskFan() {
  const { isPowerBarOn, isZoomedOut } = useRoomLighting();
  const {
    isActive: isDestructionActive,
    stages,
    hitCounts,
    hitObject,
    notifyFanBroken,
  } = useDestruction();

  const [isFanOn, setIsFanOn] = useState(true);
  const [speed, setSpeed] = useState<FanSpeed>(1);
  const [isReady, setIsReady] = useState(false);
  const [flightPhase, setFlightPhase] = useState<FanFlightPhase>("idle");

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const buckleRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<GifFramePlayer | null>(null);
  const didStartLoadRef = useRef(false);
  const frameFloatRef = useRef(0);
  const lastRenderedFrameRef = useRef(-1);
  const audioRef = useRef<FanAudioState | null>(null);
  const flightTimersRef = useRef<number[]>([]);
  const unmountedRef = useRef(false);
  const activeAudioParamsRef = useRef({
    active: false,
    rate: FAN_PLAYBACK_RATES[1],
    launching: false,
  });

  const fanStage = stages.fan;
  const stage1Cutout = useCutoutSrc(
    fanStage === 1 ? "/media/desk/Stage%201/stage1fan.jpeg" : null,
    FAN_STAGE1_OPTS
  );
  const stage2Cutout = useCutoutSrc(
    fanStage === 2 || flightPhase !== "idle" ? FAN_STAGE2_SRC : null,
    FAN_STAGE2_OPTS
  );

  const isEffectivelyOn =
    isPowerBarOn && isFanOn && fanStage === 0 && (flightPhase === "idle" || flightPhase === "launching");
  const isAudioActive = isZoomedOut && isEffectivelyOn;
  const canUseButtons =
    isZoomedOut &&
    isPowerBarOn &&
    !isDestructionActive &&
    fanStage === 0 &&
    flightPhase === "idle";
  const canSmash = isDestructionActive && isZoomedOut;

  const ensureFanAudioState = (): FanAudioState | null => {
    if (audioRef.current) {
      if (audioRef.current.ctx.state === "suspended") {
        void audioRef.current.ctx.resume().catch(() => {});
      }
      return audioRef.current;
    }

    const win = window as typeof globalThis & {
      webkitAudioContext?: typeof AudioContext;
    };
    const AudioCtx = win.AudioContext ?? win.webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    const fanGain = ctx.createGain();
    fanGain.gain.value = 0;
    fanGain.connect(ctx.destination);

    const state: FanAudioState = {
      ctx,
      fanGain,
      fanBuffer: null,
      fanSource: null,
      woodHitBuffer: null,
      metalBreakBuffer: null,
      loading: false,
    };
    audioRef.current = state;

    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => {});
    }
    return state;
  };

  const loadAudioBuffer = async (
    state: FanAudioState,
    src: string
  ): Promise<AudioBuffer | null> => {
    try {
      const res = await fetch(src);
      if (!res.ok) return null;
      const raw = await res.arrayBuffer();
      if (unmountedRef.current || audioRef.current !== state) return null;
      return await state.ctx.decodeAudioData(raw.slice(0));
    } catch {
      return null;
    }
  };

  const playFanButtonClick = () => {
    const state = ensureFanAudioState();
    if (!state?.fanBuffer) return;
    try {
      const source = state.ctx.createBufferSource();
      source.buffer = state.fanBuffer;

      const clickGain = state.ctx.createGain();
      const now = state.ctx.currentTime;
      clickGain.gain.setValueAtTime(FAN_CLICK_GAIN, now);
      clickGain.gain.setValueAtTime(
        FAN_CLICK_GAIN,
        now + Math.max(0.01, FAN_CLICK_DURATION_SEC - 0.012)
      );
      clickGain.gain.linearRampToValueAtTime(0, now + FAN_CLICK_DURATION_SEC);

      source.connect(clickGain);
      clickGain.connect(state.ctx.destination);
      source.start(now, FAN_CLICK_START_SEC, FAN_CLICK_DURATION_SEC);
    } catch {
      // Ignore audio errors
    }
  };

  const playCrashClip = (
    kind: "woodHit" | "metalBreakElectric",
    startSec: number,
    durationSec: number,
    volume: number
  ) => {
    const state = ensureFanAudioState();
    if (!state) return;

    const trigger = (buffer: AudioBuffer) => {
      if (unmountedRef.current || audioRef.current !== state) return;
      try {
        if (state.ctx.state === "suspended") {
          void state.ctx.resume().catch(() => {});
        }
        const source = state.ctx.createBufferSource();
        source.buffer = buffer;

        const gain = state.ctx.createGain();
        const now = state.ctx.currentTime;
        const safeDuration = Math.min(
          durationSec,
          Math.max(0.05, buffer.duration - startSec)
        );
        gain.gain.setValueAtTime(volume, now);
        gain.gain.setValueAtTime(
          volume,
          now + Math.max(0.02, safeDuration - 0.035)
        );
        gain.gain.linearRampToValueAtTime(0, now + safeDuration);

        source.connect(gain);
        gain.connect(state.ctx.destination);
        source.start(now, startSec, safeDuration);
      } catch {
        // Ignore audio errors
      }
    };

    const cached =
      kind === "woodHit" ? state.woodHitBuffer : state.metalBreakBuffer;
    if (cached) {
      trigger(cached);
      return;
    }

    const src = kind === "woodHit" ? WOOD_HIT_SFX_SRC : METAL_BREAK_ELECTRIC_SFX_SRC;
    void loadAudioBuffer(state, src).then((decoded) => {
      if (!decoded) return;
      if (kind === "woodHit") state.woodHitBuffer = decoded;
      else state.metalBreakBuffer = decoded;
      trigger(decoded);
    });
  };

  const clearFlightTimers = () => {
    flightTimersRef.current.forEach((id) => window.clearTimeout(id));
    flightTimersRef.current = [];
  };

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      clearFlightTimers();
      const state = audioRef.current;
      audioRef.current = null;
      if (state) {
        try {
          state.fanSource?.stop();
        } catch {
          // Ignore if already stopped
        }
        void state.ctx.close().catch(() => {});
      }
    };
  }, []);

  // Preload and keep table fan Web Audio graph synced with zoom/power/speed/launch state
  useEffect(() => {
    const rate =
      flightPhase === "launching"
        ? FAN_LAUNCH_PLAYBACK_RATE
        : FAN_PLAYBACK_RATES[speed];
    const launching = flightPhase === "launching";
    activeAudioParamsRef.current = {
      active: isAudioActive,
      rate,
      launching,
    };

    if (!isZoomedOut && !audioRef.current) return;

    const state = ensureFanAudioState();
    if (!state) return;

    if (isZoomedOut && !state.loading && !state.fanBuffer) {
      state.loading = true;
      void (async () => {
        const [fanBuf, woodBuf, metalBuf] = await Promise.all([
          loadAudioBuffer(state, FAN_AUDIO_SRC),
          loadAudioBuffer(state, WOOD_HIT_SFX_SRC),
          loadAudioBuffer(state, METAL_BREAK_ELECTRIC_SFX_SRC),
        ]);
        if (unmountedRef.current || audioRef.current !== state) return;
        state.loading = false;
        if (fanBuf) {
          state.fanBuffer = fanBuf;
          ensureFanLoopStarted(
            state,
            activeAudioParamsRef.current,
            () => unmountedRef.current,
            applyFanAudioParams
          );
        }
        if (woodBuf) state.woodHitBuffer = woodBuf;
        if (metalBuf) state.metalBreakBuffer = metalBuf;
      })();
    }

    if (state.fanBuffer) {
      ensureFanLoopStarted(
        state,
        activeAudioParamsRef.current,
        () => unmountedRef.current,
        applyFanAudioParams
      );
    }
    applyFanAudioParams(state, isAudioActive, rate, launching);

    if (state.ctx.state !== "suspended") return;

    const unlock = () => {
      const current = audioRef.current;
      if (!current) return;
      if (current.ctx.state === "suspended") {
        void current.ctx.resume().catch(() => {});
      }
      if (current.fanBuffer) {
        ensureFanLoopStarted(
          current,
          activeAudioParamsRef.current,
          () => unmountedRef.current,
          applyFanAudioParams
        );
      }
      applyFanAudioParams(
        current,
        activeAudioParamsRef.current.active,
        activeAudioParamsRef.current.rate,
        activeAudioParamsRef.current.launching
      );
    };

    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [isZoomedOut, isAudioActive, speed, flightPhase]);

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

    const effectiveGifSpeed =
      flightPhase === "launching" ? FAN_LAUNCH_GIF_SPEED : speed;
    let rafId = 0;
    let lastTime = performance.now();
    let inFlight = false;
    let cancelled = false;

    const step = (now: number) => {
      if (cancelled) return;
      const dtMs = Math.min(100, Math.max(0, now - lastTime));
      lastTime = now;

      frameFloatRef.current =
        (frameFloatRef.current + (dtMs / player.frameDelayMs) * effectiveGifSpeed) %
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
  }, [isReady, isZoomedOut, isEffectivelyOn, speed, flightPhase]);

  // Re-render last frame onto canvas when repairing back to Stage 0
  useEffect(() => {
    if (fanStage !== 0 || !isReady) return;
    const player = playerRef.current;
    const ctx = canvasRef.current?.getContext("2d");
    if (!player || !ctx) return;
    const frameIdx = Math.max(0, lastRenderedFrameRef.current);
    void player.renderFrame(frameIdx, ctx);
  }, [fanStage, isReady]);

  const startOverdriveLaunch = () => {
    clearFlightTimers();
    setFlightPhase("launching");
    triggerMichaelAiEvent("secret-fan-launch");

    const airborneTimer = window.setTimeout(() => {
      setFlightPhase("airborne");
    }, FAN_LAUNCH_DURATION_MS);

    const fallTimer = window.setTimeout(() => {
      playCrashClip("woodHit", 0.01, 0.35, 0.85);
      setFlightPhase("falling");
    }, FAN_LAUNCH_DURATION_MS + FAN_AIRBORNE_WAIT_MS);

    const crashTimer = window.setTimeout(() => {
      playCrashClip("metalBreakElectric", 0.04, 0.9, 0.9);
      setFlightPhase("crashed");
      notifyFanBroken();
      triggerMichaelAiEvent("secret-fan-crash");
    }, FAN_LAUNCH_DURATION_MS + FAN_AIRBORNE_WAIT_MS + FAN_FALL_DURATION_MS);

    flightTimersRef.current = [airborneTimer, fallTimer, crashTimer];
  };

  const handleSpeedUp = () => {
    if (!canUseButtons) return;
    playFanButtonClick();
    if (!isFanOn) {
      setIsFanOn(true);
      setSpeed(1);
      triggerMichaelAiEvent("fan-speed", { speed: 1 });
    } else if (speed < 16) {
      const nextSpeed = (speed * 2) as FanSpeed;
      setSpeed(nextSpeed);
      triggerMichaelAiEvent("fan-speed", { speed: nextSpeed });
    } else {
      startOverdriveLaunch();
    }
  };

  const handleResetSpeed = () => {
    if (!canUseButtons) return;
    playFanButtonClick();
    setIsFanOn(true);
    setSpeed(1);
  };

  const handleTogglePower = () => {
    if (!canUseButtons) return;
    playFanButtonClick();
    setIsFanOn((prev) => !prev);
  };

  const buttonInteractionClass =
    !isZoomedOut || isDestructionActive || fanStage > 0 || flightPhase !== "idle"
      ? "pointer-events-none"
      : isPowerBarOn
      ? "pointer-events-auto cursor-pointer hover:bg-white/20 active:bg-black/25"
      : "pointer-events-auto cursor-not-allowed";

  const showDamagedStage1 = fanStage === 1 && stage1Cutout && flightPhase === "idle";
  const showDamagedStage2 =
    fanStage === 2 || flightPhase === "falling" || flightPhase === "crashed";
  const stage2ImgSrc = stage2Cutout ?? FAN_STAGE2_SRC;
  const isAirborne = flightPhase === "airborne";
  const showButtons =
    !isDestructionActive && fanStage === 0 && flightPhase === "idle";

  const flightAnimationClass =
    flightPhase === "launching"
      ? "desk-fan-launch"
      : flightPhase === "falling"
      ? "desk-fan-crash-fall"
      : flightPhase === "crashed" && !(canSmash && hitCounts.fan > 0)
      ? "desk-fan-crash-land"
      : "";

  return (
    <div
      className={`absolute -translate-y-full select-none pointer-events-none ${
        showDamagedStage2
          ? "top-[calc(54%+min(17.5vw,22.5vh))] left-[89%] w-[26%] aspect-[3/4]"
          : "top-[calc(51%+min(16vw,20.5vh))] left-[91%] w-[23%] aspect-[213/264]"
      } ${isAirborne ? "opacity-0 invisible" : ""}`}
    >
      <div
        ref={buckleRef}
        className={`relative w-full h-full ${flightAnimationClass}`}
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
            src={stage2ImgSrc}
            alt="Destroyed desk fan"
            draggable={false}
            className="block w-full h-full object-contain pointer-events-none select-none translate-y-[6%]"
          />
        )}

        {/* Darken baked-in red indicator LEDs when the fan or power bar is off */}
        {!isEffectivelyOn && fanStage === 0 && flightPhase === "idle" && (
          <div
            aria-hidden="true"
            className="absolute left-[47.4%] top-[58.3%] w-[5.6%] h-[6.9%] bg-[#19191d]/82 rounded-[2px] pointer-events-none"
          />
        )}
      </div>

      {/* Normal mode 3 fan buttons */}
      {showButtons && (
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
