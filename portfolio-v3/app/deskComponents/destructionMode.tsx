"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { apiUrl } from "@/app/_computerScreen/utils/apiBase";
import { triggerMichaelAiEvent } from "@/app/_computerScreen/utils/michaelAiStore";
import { setSpeakerDamageLevel } from "@/app/_computerScreen/utils/retroSpeakerAudio";
import { preloadDeskCutouts } from "./cutoutImage";

export const HAMMER_POSITION_CLASS =
  "absolute top-[calc(57%+min(18.5vw,23.5vh))] left-[-24%] w-[19%] aspect-square -rotate-[18deg]";

const PERSONAL_BEST_STORAGE_KEY = "mtos_destruction_best_ms_v1";

function formatBestTime(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms) || ms < 0) return "--";
  const totalHundredths = Math.round(ms / 10);
  const hundredths = totalHundredths % 100;
  const totalSeconds = Math.floor(totalHundredths / 100);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(
    2,
    "0"
  )}.${String(hundredths).padStart(2, "0")}`;
}

function readStoredPersonalBest(): number | null {
  try {
    const raw = window.localStorage.getItem(PERSONAL_BEST_STORAGE_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    if (Number.isInteger(parsed) && parsed >= 500 && parsed <= 86_400_000) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredPersonalBest(ms: number): void {
  try {
    window.localStorage.setItem(PERSONAL_BEST_STORAGE_KEY, String(ms));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export type DestructibleId =
  | "desk"
  | "desklamp"
  | "leftspeaker"
  | "rightspeaker"
  | "fan"
  | "keyboard"
  | "mouse"
  | "whiteboard"
  | "crt"
  | "shelf"
  | "mugs"
  | "dimensionpc"
  | "messycables"
  | "guitar"
  | "garbagecan";

export const DESTRUCTIBLE_IDS: readonly DestructibleId[] = [
  "desk",
  "desklamp",
  "leftspeaker",
  "rightspeaker",
  "fan",
  "keyboard",
  "mouse",
  "whiteboard",
  "crt",
  "shelf",
  "mugs",
  "dimensionpc",
  "messycables",
  "guitar",
  "garbagecan",
] as const;

export const MAX_DESTRUCTION_POINTS = DESTRUCTIBLE_IDS.length * 150;

const STAGE_2_CALLOUTS = ["DEMOLISHED", "RUINED", "BUSTED", "BROKEN"] as const;
type Stage2Callout = (typeof STAGE_2_CALLOUTS)[number];

export interface ScorePopup {
  id: number;
  x: number;
  y: number;
  points: number;
  callout: Stage2Callout | null;
  isStage2: boolean;
}

export type DamageStage = 0 | 1 | 2;
export type RepairPhase = "idle" | "fading-in" | "black" | "fading-out";

type StagesMap = Record<DestructibleId, DamageStage>;
type HitCountsMap = Record<DestructibleId, number>;

interface SwingState {
  id: number;
  targetX: number;
  targetY: number;
  phase: "ready" | "strike" | "return";
}

const BREAK_CHANCE = 0.1;
const CERAMIC_BREAK_SFX_SRC =
  "/soundEffects/freesound_community-breaking-ceramic-tile-71248.mp3";

type DestructionSfxKey =
  | "metalHit"
  | "metalBreak"
  | "metalBreakElectric"
  | "plasticHit"
  | "plasticBreak"
  | "woodHit"
  | "woodBreak";

interface SfxClipWindow {
  startSec: number;
  durationSec: number;
}

interface DestructionSfxConfig {
  src: string;
  volume: number;
  clips: readonly SfxClipWindow[];
}

const DESTRUCTION_SFX: Record<DestructionSfxKey, DestructionSfxConfig> = {
  metalHit: {
    src: "/soundEffects/metalHit.mp3",
    volume: 0.65,
    clips: [{ startSec: 0.0, durationSec: 0.32 }],
  },
  metalBreak: {
    src: "/soundEffects/metalBreak.mp3",
    volume: 0.78,
    clips: [{ startSec: 0.0, durationSec: 0.44 }],
  },
  metalBreakElectric: {
    src: "/soundEffects/metalBreakElectric.mp3",
    volume: 0.9,
    clips: [{ startSec: 0.04, durationSec: 0.9 }],
  },
  plasticHit: {
    src: "/soundEffects/woodHit.mp3",
    volume: 0.95,
    clips: [{ startSec: 0.94, durationSec: 0.28 }],
  },
  plasticBreak: {
    src: "/soundEffects/plasticBreak.mp3",
    volume: 0.85,
    clips: [{ startSec: 0.1, durationSec: 1.05 }],
  },
  woodHit: {
    src: "/soundEffects/woodHit.mp3",
    volume: 0.7,
    clips: [
      { startSec: 0.01, durationSec: 0.29 },
      { startSec: 0.47, durationSec: 0.31 },
      { startSec: 0.89, durationSec: 0.31 },
      { startSec: 1.33, durationSec: 0.27 },
    ],
  },
  woodBreak: {
    src: "/soundEffects/woodBreak.mp3",
    volume: 0.82,
    clips: [
      { startSec: 0.07, durationSec: 0.41 },
      { startSec: 0.62, durationSec: 0.5 },
      { startSec: 1.45, durationSec: 0.41 },
      { startSec: 2.22, durationSec: 0.42 },
      { startSec: 2.81, durationSec: 0.4 },
      { startSec: 3.38, durationSec: 0.41 },
    ],
  },
};

const DESTRUCTION_SFX_KEYS = Object.keys(
  DESTRUCTION_SFX
) as DestructionSfxKey[];

const DESTRUCTION_SFX_MAP: Record<
  Exclude<DestructibleId, "mugs">,
  { hit: DestructionSfxKey; break: DestructionSfxKey }
> = {
  crt: { hit: "plasticHit", break: "metalBreakElectric" },
  desklamp: { hit: "metalHit", break: "metalBreakElectric" },
  leftspeaker: { hit: "plasticHit", break: "plasticBreak" },
  rightspeaker: { hit: "plasticHit", break: "plasticBreak" },
  keyboard: { hit: "plasticHit", break: "plasticBreak" },
  mouse: { hit: "plasticHit", break: "plasticBreak" },
  desk: { hit: "woodHit", break: "woodBreak" },
  shelf: { hit: "woodHit", break: "woodBreak" },
  whiteboard: { hit: "plasticHit", break: "plasticBreak" },
  fan: { hit: "metalHit", break: "metalBreakElectric" },
  garbagecan: { hit: "metalHit", break: "metalBreak" },
  messycables: { hit: "plasticHit", break: "metalBreakElectric" },
  guitar: { hit: "plasticHit", break: "plasticBreak" },
  dimensionpc: { hit: "plasticHit", break: "metalBreakElectric" },
};

interface ActiveSfxHandle {
  stop: () => void;
}

function createInitialStages(): StagesMap {
  return {
    desk: 0,
    desklamp: 0,
    leftspeaker: 0,
    rightspeaker: 0,
    fan: 0,
    keyboard: 0,
    mouse: 0,
    whiteboard: 0,
    crt: 0,
    shelf: 0,
    mugs: 0,
    dimensionpc: 0,
    messycables: 0,
    guitar: 0,
    garbagecan: 0,
  };
}

function createInitialHitCounts(): HitCountsMap {
  return {
    desk: 0,
    desklamp: 0,
    leftspeaker: 0,
    rightspeaker: 0,
    fan: 0,
    keyboard: 0,
    mouse: 0,
    whiteboard: 0,
    crt: 0,
    shelf: 0,
    mugs: 0,
    dimensionpc: 0,
    messycables: 0,
    guitar: 0,
    garbagecan: 0,
  };
}

export interface RepairPromptAnchor {
  x: number;
  y: number;
}

export interface DestructionContextValue {
  isActive: boolean;
  isHammerUnlocked: boolean;
  isZoomedOut: boolean;
  stages: StagesMap;
  hitCounts: HitCountsMap;
  points: number;
  maxPoints: number;
  scorePopups: ScorePopup[];
  personalBestMs: number | null;
  globalBestMs: number | null;
  runStartTimeMs: number | null;
  completedRunMs: number | null;
  repairPhase: RepairPhase;
  repairNonce: number;
  showRepairPrompt: boolean;
  repairPromptAnchor: RepairPromptAnchor | null;
  swingState: SwingState | null;
  activateDestruction: () => void;
  unlockHammer: () => void;
  toggleRepairPrompt: (anchor?: RepairPromptAnchor) => void;
  confirmRepair: () => void;
  hitObject: (id: DestructibleId, clientX: number, clientY: number) => void;
  notifyMugsBroken: () => void;
  notifyFanBroken: () => void;
}

const DEFAULT_VALUE: DestructionContextValue = {
  isActive: false,
  isHammerUnlocked: false,
  isZoomedOut: false,
  stages: createInitialStages(),
  hitCounts: createInitialHitCounts(),
  points: 0,
  maxPoints: MAX_DESTRUCTION_POINTS,
  scorePopups: [],
  personalBestMs: null,
  globalBestMs: null,
  runStartTimeMs: null,
  completedRunMs: null,
  repairPhase: "idle",
  repairNonce: 0,
  showRepairPrompt: false,
  repairPromptAnchor: null,
  swingState: null,
  activateDestruction: () => {},
  unlockHammer: () => {},
  toggleRepairPrompt: () => {},
  confirmRepair: () => {},
  hitObject: () => {},
  notifyMugsBroken: () => {},
  notifyFanBroken: () => {},
};

const DestructionContext = createContext<DestructionContextValue>(DEFAULT_VALUE);

export function useDestruction(): DestructionContextValue {
  return useContext(DestructionContext);
}

export function DestructionProvider({
  isZoomedOut,
  onRepairComplete,
  children,
}: {
  isZoomedOut: boolean;
  onRepairComplete?: () => void;
  children: ReactNode;
}) {
  const [isActive, setIsActive] = useState(false);
  const [isHammerUnlocked, setIsHammerUnlocked] = useState(false);
  const [stages, setStages] = useState<StagesMap>(createInitialStages);
  const [hitCounts, setHitCounts] = useState<HitCountsMap>(
    createInitialHitCounts
  );
  const [points, setPoints] = useState(0);
  const [scorePopups, setScorePopups] = useState<ScorePopup[]>([]);
  const [personalBestMs, setPersonalBestMs] = useState<number | null>(null);
  const [globalBestMs, setGlobalBestMs] = useState<number | null>(null);
  const [runStartTimeMs, setRunStartTimeMs] = useState<number | null>(null);
  const [completedRunMs, setCompletedRunMs] = useState<number | null>(null);
  const [repairPhase, setRepairPhase] = useState<RepairPhase>("idle");
  const [repairNonce, setRepairNonce] = useState(0);
  const [showRepairPrompt, setShowRepairPrompt] = useState(false);
  const [repairPromptAnchor, setRepairPromptAnchor] =
    useState<RepairPromptAnchor | null>(null);
  const [swingState, setSwingState] = useState<SwingState | null>(null);

  const isActiveRef = useRef(false);
  const stagesRef = useRef<StagesMap>(stages);
  const pointsRef = useRef(0);
  const runStartTimeRef = useRef<number>(0);
  const runCompletedRef = useRef(false);
  const personalBestRef = useRef<number | null>(null);
  const mugsBrokenNormalRef = useRef(false);
  const fanBrokenNormalRef = useRef(false);
  const swingIdRef = useRef(1);
  const popupIdRef = useRef(1);
  const swingRafRef = useRef<number | null>(null);
  const swingTimersRef = useRef<number[]>([]);
  const popupTimersRef = useRef<number[]>([]);
  const repairTimersRef = useRef<number[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sfxBuffersRef = useRef<Partial<Record<DestructionSfxKey, AudioBuffer>>>(
    {}
  );
  const sfxLoadingRef = useRef<
    Partial<Record<DestructionSfxKey, Promise<AudioBuffer | null>>>
  >({});
  const activeHitByObjectRef = useRef<
    Partial<Record<DestructibleId, ActiveSfxHandle>>
  >({});
  const hitTokenByObjectRef = useRef<Partial<Record<DestructibleId, number>>>(
    {}
  );
  const activeBreakHandlesRef = useRef<Set<ActiveSfxHandle>>(new Set());
  const lastClipIndexRef = useRef<Partial<Record<DestructionSfxKey, number>>>(
    {}
  );
  const ceramicAudioRef = useRef<HTMLAudioElement | null>(null);
  const ceramicStopTimerRef = useRef<number | null>(null);
  const onRepairCompleteRef = useRef(onRepairComplete);

  useEffect(() => {
    isActiveRef.current = isActive;
  }, [isActive]);

  useEffect(() => {
    stagesRef.current = stages;
  }, [stages]);

  useEffect(() => {
    onRepairCompleteRef.current = onRepairComplete;
  }, [onRepairComplete]);

  // Progressively degrade OS audio as left/right speakers break (4 = completely muted)
  useEffect(() => {
    const level = Math.min(
      4,
      stages.leftspeaker + stages.rightspeaker
    ) as 0 | 1 | 2 | 3 | 4;
    setSpeakerDamageLevel(level);
  }, [stages.leftspeaker, stages.rightspeaker]);

  const clearSwingTimers = () => {
    if (swingRafRef.current !== null) {
      window.cancelAnimationFrame(swingRafRef.current);
      swingRafRef.current = null;
    }
    swingTimersRef.current.forEach((id) => window.clearTimeout(id));
    swingTimersRef.current = [];
  };

  const clearRepairTimers = () => {
    repairTimersRef.current.forEach((id) => window.clearTimeout(id));
    repairTimersRef.current = [];
  };

  const clearPopupTimers = () => {
    popupTimersRef.current.forEach((id) => window.clearTimeout(id));
    popupTimersRef.current = [];
  };

  const stopAllDestructionSfx = useCallback(() => {
    const activeHits = activeHitByObjectRef.current;
    (Object.keys(activeHits) as DestructibleId[]).forEach((key) => {
      activeHits[key]?.stop();
      delete activeHits[key];
    });
    activeBreakHandlesRef.current.forEach((handle) => handle.stop());
    activeBreakHandlesRef.current.clear();
  }, []);

  useEffect(() => {
    return () => {
      clearSwingTimers();
      clearRepairTimers();
      clearPopupTimers();
      stopAllDestructionSfx();
      if (ceramicStopTimerRef.current !== null) {
        window.clearTimeout(ceramicStopTimerRef.current);
      }
      ceramicAudioRef.current?.pause();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
      setSpeakerDamageLevel(0);
    };
  }, [stopAllDestructionSfx]);

  const getOrCreateAudioContext = useCallback((): AudioContext | null => {
    try {
      const win = window as typeof globalThis & {
        webkitAudioContext?: typeof AudioContext;
      };
      const AudioCtx = win.AudioContext ?? win.webkitAudioContext;
      if (!AudioCtx) return null;

      let ctx = audioCtxRef.current;
      if (!ctx) {
        ctx = new AudioCtx();
        audioCtxRef.current = ctx;
      }
      if (ctx.state === "suspended") {
        void ctx.resume().catch(() => {});
      }
      return ctx;
    } catch {
      return null;
    }
  }, []);

  const ensureBufferLoaded = useCallback(
    (key: DestructionSfxKey): Promise<AudioBuffer | null> => {
      const cached = sfxBuffersRef.current[key];
      if (cached) return Promise.resolve(cached);

      const inflight = sfxLoadingRef.current[key];
      if (inflight) return inflight;

      const ctx = getOrCreateAudioContext();
      if (!ctx) return Promise.resolve(null);

      const promise = fetch(DESTRUCTION_SFX[key].src)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((arr) => (arr ? ctx.decodeAudioData(arr) : null))
        .then((decoded) => {
          if (decoded) {
            sfxBuffersRef.current[key] = decoded;
          }
          delete sfxLoadingRef.current[key];
          return decoded;
        })
        .catch(() => {
          delete sfxLoadingRef.current[key];
          return null;
        });

      sfxLoadingRef.current[key] = promise;
      return promise;
    },
    [getOrCreateAudioContext]
  );

  const preloadDestructionSfx = useCallback(() => {
    for (const key of DESTRUCTION_SFX_KEYS) {
      void ensureBufferLoaded(key);
    }
  }, [ensureBufferLoaded]);

  const playTextureClip = useCallback(
    (
      key: DestructionSfxKey,
      options: { interruptObjectId?: DestructibleId; hitToken?: number } = {}
    ) => {
      const { interruptObjectId, hitToken } = options;

      const startWithBuffer = (buffer: AudioBuffer) => {
        if (
          interruptObjectId !== undefined &&
          hitToken !== undefined &&
          hitTokenByObjectRef.current[interruptObjectId] !== hitToken
        ) {
          return;
        }

        const ctx = getOrCreateAudioContext();
        if (!ctx) return;

        const config = DESTRUCTION_SFX[key];
        let clipIdx = 0;
        if (config.clips.length > 1) {
          clipIdx = Math.floor(Math.random() * config.clips.length);
          if (clipIdx === lastClipIndexRef.current[key]) {
            clipIdx = (clipIdx + 1) % config.clips.length;
          }
          lastClipIndexRef.current[key] = clipIdx;
        }
        const clip = config.clips[clipIdx];
        const safeStart = Math.min(clip.startSec, Math.max(0, buffer.duration - 0.05));
        const safeDur = Math.max(
          0.04,
          Math.min(clip.durationSec, buffer.duration - safeStart)
        );

        const source = ctx.createBufferSource();
        source.buffer = buffer;

        const gain = ctx.createGain();
        const now = ctx.currentTime;
        const fadeOutDur = Math.min(0.015, safeDur * 0.25);
        gain.gain.setValueAtTime(config.volume, now);
        gain.gain.setValueAtTime(config.volume, Math.max(now, now + safeDur - fadeOutDur));
        gain.gain.linearRampToValueAtTime(0.0001, now + safeDur);

        source.connect(gain);
        gain.connect(ctx.destination);

        let stopped = false;
        const handle: ActiveSfxHandle = {
          stop: () => {
            if (stopped) return;
            stopped = true;
            try {
              source.stop();
            } catch {
              // Ignore if already ended
            }
          },
        };

        if (interruptObjectId !== undefined) {
          activeHitByObjectRef.current[interruptObjectId]?.stop();
          activeHitByObjectRef.current[interruptObjectId] = handle;
          source.onended = () => {
            stopped = true;
            if (activeHitByObjectRef.current[interruptObjectId] === handle) {
              delete activeHitByObjectRef.current[interruptObjectId];
            }
            source.disconnect();
            gain.disconnect();
          };
        } else {
          activeBreakHandlesRef.current.add(handle);
          source.onended = () => {
            stopped = true;
            activeBreakHandlesRef.current.delete(handle);
            source.disconnect();
            gain.disconnect();
          };
        }

        source.start(now, safeStart, safeDur);
      };

      const cached = sfxBuffersRef.current[key];
      if (cached) {
        startWithBuffer(cached);
        return;
      }

      void ensureBufferLoaded(key).then((decoded) => {
        if (decoded) {
          startWithBuffer(decoded);
        }
      });
    },
    [ensureBufferLoaded, getOrCreateAudioContext]
  );

  const playCeramicImpactSfx = useCallback(
    (brokeStage: boolean) => {
      try {
        const ctx = getOrCreateAudioContext();
        if (!ctx) return;

        const now = ctx.currentTime;

        // Low hammer thud oscillator
        const thud = ctx.createOscillator();
        const thudGain = ctx.createGain();
        thud.type = "sine";
        thud.frequency.setValueAtTime(280 * (brokeStage ? 1.18 : 1), now);
        thud.frequency.exponentialRampToValueAtTime(38, now + 0.14);

        thudGain.gain.setValueAtTime(brokeStage ? 0.36 : 0.24, now);
        thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

        thud.connect(thudGain);
        thudGain.connect(ctx.destination);
        thud.start(now);
        thud.stop(now + 0.18);

        // Short noise burst for ceramic crunch / crack texture
        const dur = brokeStage ? 0.24 : 0.085;
        const bufferLen = Math.max(1, Math.floor(ctx.sampleRate * dur));
        const buffer = ctx.createBuffer(1, bufferLen, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferLen; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferLen, 1.5);
        }

        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = "highpass";
        filter.frequency.value = 2200;
        filter.Q.value = 1.0;

        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(brokeStage ? 0.32 : 0.16, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(ctx.destination);
        noise.start(now);
      } catch {
        // Ignore audio errors
      }
    },
    [getOrCreateAudioContext]
  );

  const playCeramicShatterSfx = useCallback(() => {
    try {
      let audio = ceramicAudioRef.current;
      if (!audio) {
        audio = new Audio(CERAMIC_BREAK_SFX_SRC);
        audio.preload = "auto";
        ceramicAudioRef.current = audio;
      }
      if (ceramicStopTimerRef.current !== null) {
        window.clearTimeout(ceramicStopTimerRef.current);
      }
      audio.volume = 0.8;
      const startSec = 0.88;
      if (audio.readyState >= 1) {
        audio.currentTime = startSec;
      } else {
        audio.addEventListener(
          "loadedmetadata",
          () => {
            try {
              audio!.currentTime = startSec;
            } catch {
              // Ignore seek error
            }
          },
          { once: true }
        );
      }
      void audio.play().catch(() => {});
      ceramicStopTimerRef.current = window.setTimeout(() => {
        ceramicStopTimerRef.current = null;
        audio?.pause();
      }, 1770);
    } catch {
      // Ignore audio errors
    }
  }, []);

  const notifyMugsBroken = useCallback(() => {
    mugsBrokenNormalRef.current = true;
    stagesRef.current = { ...stagesRef.current, mugs: 1 };
    setStages((prev) => (prev.mugs >= 1 ? prev : { ...prev, mugs: 1 }));
  }, []);

  const notifyFanBroken = useCallback(() => {
    fanBrokenNormalRef.current = true;
    const prevFanStage = stagesRef.current.fan;
    if (prevFanStage >= 2) return;

    const remainingPoints = prevFanStage === 0 ? 150 : 100;
    stagesRef.current = { ...stagesRef.current, fan: 2 };
    setStages((prev) => (prev.fan >= 2 ? prev : { ...prev, fan: 2 }));

    if (isActiveRef.current) {
      const nextPoints = Math.min(
        MAX_DESTRUCTION_POINTS,
        pointsRef.current + remainingPoints
      );
      pointsRef.current = nextPoints;
      setPoints(nextPoints);
    }
  }, []);

  const unlockHammer = useCallback(() => {
    setIsHammerUnlocked(true);
  }, []);

  const activateDestruction = useCallback(() => {
    if (!isHammerUnlocked || repairPhase !== "idle") return;
    preloadDeskCutouts();
    preloadDestructionSfx();

    const nextStages = createInitialStages();
    let initialPoints = 0;
    if (mugsBrokenNormalRef.current || stagesRef.current.mugs >= 1) {
      nextStages.mugs = 1;
      initialPoints += 150;
    }
    if (fanBrokenNormalRef.current || stagesRef.current.fan >= 2) {
      nextStages.fan = 2;
      initialPoints += 150;
    }

    stagesRef.current = nextStages;
    pointsRef.current = initialPoints;
    const now = performance.now();
    runStartTimeRef.current = now;
    setRunStartTimeMs(now);
    setCompletedRunMs(null);
    runCompletedRef.current = false;

    const storedPersonal = readStoredPersonalBest();
    personalBestRef.current = storedPersonal;
    setPersonalBestMs(storedPersonal);

    void fetch(apiUrl("/api/destruction-highscore"), { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { bestTimeMs?: unknown } | null) => {
        if (
          data &&
          typeof data.bestTimeMs === "number" &&
          Number.isInteger(data.bestTimeMs) &&
          data.bestTimeMs >= 500
        ) {
          const fetchedBest = data.bestTimeMs;
          setGlobalBestMs((prev) =>
            prev === null ? fetchedBest : Math.min(prev, fetchedBest)
          );
        }
      })
      .catch(() => {});

    clearPopupTimers();
    setStages(nextStages);
    setHitCounts(createInitialHitCounts());
    setPoints(initialPoints);
    setScorePopups([]);
    setShowRepairPrompt(false);
    setRepairPromptAnchor(null);
    setSwingState(null);
    setIsActive(true);
    triggerMichaelAiEvent("destruction-start");
  }, [isHammerUnlocked, repairPhase, preloadDestructionSfx]);

  const toggleRepairPrompt = useCallback(
    (anchor?: RepairPromptAnchor) => {
      if (!isActive || repairPhase !== "idle") return;
      if (anchor) {
        setRepairPromptAnchor(anchor);
      }
      setShowRepairPrompt((prev) => !prev);
    },
    [isActive, repairPhase]
  );

  const hitObject = useCallback(
    (id: DestructibleId, clientX: number, clientY: number) => {
      if (!isActive || repairPhase !== "idle") return;
      setShowRepairPrompt(false);
      setRepairPromptAnchor(null);

      // Trigger object buckle animation
      setHitCounts((prev) => ({ ...prev, [id]: prev[id] + 1 }));

      // Restart hammer animation cleanly from resting hammerhold.png on every click
      clearSwingTimers();
      const swingId = swingIdRef.current++;
      setSwingState({
        id: swingId,
        targetX: clientX,
        targetY: clientY,
        phase: "ready",
      });
      swingRafRef.current = window.requestAnimationFrame(() => {
        swingRafRef.current = null;
        setSwingState((cur) =>
          cur && cur.id === swingId ? { ...cur, phase: "strike" } : cur
        );
      });
      swingTimersRef.current = [
        window.setTimeout(() => {
          setSwingState((cur) =>
            cur && cur.id === swingId ? { ...cur, phase: "return" } : cur
          );
        }, 115),
        window.setTimeout(() => {
          setSwingState((cur) => (cur && cur.id === swingId ? null : cur));
        }, 250),
      ];

      // Fan always breaks into Stage 1 on its first hit; all other transitions use a non-stacking 10% roll
      const currentStage = stagesRef.current[id];
      const maxStage: DamageStage = id === "mugs" ? 1 : 2;
      let brokeStage = false;
      const shouldAdvance =
        (id === "fan" && currentStage === 0) || Math.random() < BREAK_CHANCE;

      if (currentStage < maxStage && shouldAdvance) {
        brokeStage = true;
        const nextStage = (currentStage + 1) as DamageStage;
        const nextStages = { ...stagesRef.current, [id]: nextStage };
        stagesRef.current = nextStages;
        setStages(nextStages);

        const reward =
          id === "mugs" ? 150 : nextStage === 1 ? 50 : 100;
        const nextPoints = Math.min(
          MAX_DESTRUCTION_POINTS,
          pointsRef.current + reward
        );
        pointsRef.current = nextPoints;
        setPoints(nextPoints);

        const isFinalBreak = nextStage === maxStage;
        const callout: Stage2Callout | null = isFinalBreak
          ? STAGE_2_CALLOUTS[
              Math.floor(Math.random() * STAGE_2_CALLOUTS.length)
            ]
          : null;
        const popupId = popupIdRef.current++;
        setScorePopups((prev) => [
          ...prev,
          {
            id: popupId,
            x: clientX,
            y: clientY,
            points: reward,
            callout,
            isStage2: isFinalBreak,
          },
        ]);
        const removeTimer = window.setTimeout(() => {
          popupTimersRef.current = popupTimersRef.current.filter(
            (t) => t !== removeTimer
          );
          setScorePopups((prev) => prev.filter((p) => p.id !== popupId));
        }, 1150);
        popupTimersRef.current.push(removeTimer);

        if (nextPoints >= MAX_DESTRUCTION_POINTS && !runCompletedRef.current) {
          runCompletedRef.current = true;
          const elapsedMs = Math.max(
            500,
            Math.round(performance.now() - runStartTimeRef.current)
          );
          setCompletedRunMs(elapsedMs);

          if (
            personalBestRef.current === null ||
            elapsedMs < personalBestRef.current
          ) {
            personalBestRef.current = elapsedMs;
            setPersonalBestMs(elapsedMs);
            writeStoredPersonalBest(elapsedMs);
          }

          setGlobalBestMs((prev) =>
            prev === null ? elapsedMs : Math.min(prev, elapsedMs)
          );

          void fetch(apiUrl("/api/destruction-highscore"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ timeMs: elapsedMs }),
            cache: "no-store",
          })
            .then((res) => (res.ok ? res.json() : null))
            .then((data: { bestTimeMs?: unknown } | null) => {
              if (
                data &&
                typeof data.bestTimeMs === "number" &&
                Number.isInteger(data.bestTimeMs) &&
                data.bestTimeMs >= 500
              ) {
                setGlobalBestMs(data.bestTimeMs);
              }
            })
            .catch(() => {});
        }

        if (id === "mugs") {
          mugsBrokenNormalRef.current = true;
          playCeramicShatterSfx();
        }
        triggerMichaelAiEvent("destruction-break", { id, stage: nextStage });
      }

      if (id === "mugs") {
        playCeramicImpactSfx(brokeStage);
      } else {
        // Stop any active hit clip on this same object (never stops playing break sounds)
        activeHitByObjectRef.current[id]?.stop();
        delete activeHitByObjectRef.current[id];

        const nextToken = (hitTokenByObjectRef.current[id] ?? 0) + 1;
        hitTokenByObjectRef.current[id] = nextToken;

        const mapping = DESTRUCTION_SFX_MAP[id];
        if (brokeStage) {
          playTextureClip(mapping.break, {});
        } else {
          playTextureClip(mapping.hit, {
            interruptObjectId: id,
            hitToken: nextToken,
          });
        }
      }
    },
    [
      isActive,
      repairPhase,
      playCeramicImpactSfx,
      playCeramicShatterSfx,
      playTextureClip,
    ]
  );

  const confirmRepair = useCallback(() => {
    if (!isActive || repairPhase !== "idle") return;
    setShowRepairPrompt(false);
    setRepairPromptAnchor(null);
    clearSwingTimers();
    clearRepairTimers();
    clearPopupTimers();
    stopAllDestructionSfx();
    setSwingState(null);
    setScorePopups([]);
    setRepairPhase("fading-in");

    repairTimersRef.current = [
      window.setTimeout(() => {
        setRepairPhase("black");
        const cleanStages = createInitialStages();
        stagesRef.current = cleanStages;
        pointsRef.current = 0;
        runCompletedRef.current = false;
        setRunStartTimeMs(null);
        setCompletedRunMs(null);
        setStages(cleanStages);
        setHitCounts(createInitialHitCounts());
        setPoints(0);
        mugsBrokenNormalRef.current = false;
        fanBrokenNormalRef.current = false;
        setIsActive(false);
        setRepairNonce((n) => n + 1);
        setSpeakerDamageLevel(0);
        onRepairCompleteRef.current?.();
        triggerMichaelAiEvent("destruction-repair");
      }, 640),
      window.setTimeout(() => {
        setRepairPhase("fading-out");
      }, 1020),
      window.setTimeout(() => {
        setRepairPhase("idle");
      }, 1680),
    ];
  }, [isActive, repairPhase, stopAllDestructionSfx]);

  const value = useMemo<DestructionContextValue>(
    () => ({
      isActive,
      isHammerUnlocked,
      isZoomedOut,
      stages,
      hitCounts,
      points,
      maxPoints: MAX_DESTRUCTION_POINTS,
      scorePopups,
      personalBestMs,
      globalBestMs,
      runStartTimeMs,
      completedRunMs,
      repairPhase,
      repairNonce,
      showRepairPrompt,
      repairPromptAnchor,
      swingState,
      activateDestruction,
      unlockHammer,
      toggleRepairPrompt,
      confirmRepair,
      hitObject,
      notifyMugsBroken,
      notifyFanBroken,
    }),
    [
      isActive,
      isHammerUnlocked,
      isZoomedOut,
      stages,
      hitCounts,
      points,
      scorePopups,
      personalBestMs,
      globalBestMs,
      runStartTimeMs,
      completedRunMs,
      repairPhase,
      repairNonce,
      showRepairPrompt,
      repairPromptAnchor,
      swingState,
      activateDestruction,
      unlockHammer,
      toggleRepairPrompt,
      confirmRepair,
      hitObject,
      notifyMugsBroken,
      notifyFanBroken,
    ]
  );

  return (
    <DestructionContext.Provider value={value}>
      {children}
    </DestructionContext.Provider>
  );
}

export function DeskHammer() {
  const {
    isActive,
    isHammerUnlocked,
    isZoomedOut,
    repairPhase,
    activateDestruction,
  } = useDestruction();

  if (!isZoomedOut || isActive || !isHammerUnlocked) return null;

  const canInteract = repairPhase === "idle";

  return (
    <div
      className={`${HAMMER_POSITION_CLASS} z-[15] select-none pointer-events-none`}
    >
      <button
        type="button"
        disabled={!canInteract}
        onClick={(e) => {
          e.stopPropagation();
          activateDestruction();
        }}
        aria-label="Pick up hammer"
        className={`relative block w-full h-full bg-transparent border-0 p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/80 ${
          canInteract
            ? "pointer-events-auto cursor-pointer transition-transform duration-150 hover:scale-[1.04] active:scale-[0.97]"
            : "pointer-events-none"
        }`}
      >
        <img
          src="/media/desk/hammer.png"
          alt="Hammer"
          draggable={false}
          decoding="async"
          className="block w-full h-full object-contain pointer-events-none select-none opacity-100"
        />
      </button>
    </div>
  );
}

export function GlowingHammerSilhouette() {
  const { isActive, isZoomedOut, repairPhase, toggleRepairPrompt } =
    useDestruction();

  if (!isZoomedOut || !isActive) return null;

  const canInteract = repairPhase === "idle";

  return (
    <div
      className={`${HAMMER_POSITION_CLASS} select-none pointer-events-none`}
    >
      {/* Soft warm radial glow behind silhouette so it stands out in darkness */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-[18%] rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(254, 240, 138, 0.38) 0%, rgba(250, 204, 21, 0.14) 45%, transparent 72%)",
        }}
      />
      <button
        type="button"
        disabled={!canInteract}
        onClick={(e) => {
          e.stopPropagation();
          const rect = e.currentTarget.getBoundingClientRect();
          toggleRepairPrompt({
            x: rect.left + rect.width * 0.55,
            y: rect.top + rect.height * 0.14,
          });
        }}
        aria-label="Hammer silhouette — call Michael to fix stuff"
        className={`relative block w-full h-full bg-transparent border-0 p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/80 ${
          canInteract
            ? "pointer-events-auto cursor-pointer transition-transform duration-150 hover:scale-[1.04] active:scale-[0.97]"
            : "pointer-events-none"
        }`}
      >
        <img
          src="/media/desk/hammer.png"
          alt=""
          draggable={false}
          decoding="async"
          className="block w-full h-full object-contain pointer-events-none select-none brightness-0 opacity-85 drop-shadow-[0_0_5px_rgba(255,251,210,0.95)] drop-shadow-[0_0_14px_rgba(250,204,21,0.75)]"
        />
      </button>
    </div>
  );
}

export function DestructionOverlay() {
  const {
    isActive,
    isZoomedOut,
    points,
    maxPoints,
    scorePopups,
    personalBestMs,
    globalBestMs,
    runStartTimeMs,
    completedRunMs,
    repairPhase,
    showRepairPrompt,
    repairPromptAnchor,
    confirmRepair,
    swingState,
  } = useDestruction();

  const cursorRef = useRef<HTMLCanvasElement>(null);
  const heldHammerRef = useRef<HTMLDivElement>(null);
  const mousePosRef = useRef({ x: 0, y: 0 });
  const [viewport, setViewport] = useState({ w: 1280, h: 720 });
  const [isCursorVisible, setIsCursorVisible] = useState(false);
  const [liveRunMs, setLiveRunMs] = useState(0);

  // Tick current run timer while a run is active and incomplete
  useEffect(() => {
    if (!isActive || runStartTimeMs === null || completedRunMs !== null) {
      return;
    }
    const intervalId = window.setInterval(() => {
      setLiveRunMs(Math.max(0, Math.round(performance.now() - runStartTimeMs)));
    }, 50);
    return () => window.clearInterval(intervalId);
  }, [isActive, runStartTimeMs, completedRunMs]);

  const displayedRunMs =
    completedRunMs ?? (runStartTimeMs !== null ? liveRunMs : 0);

  // Measure viewport so swing hammer aligns accurately across window sizes
  useEffect(() => {
    const update = () =>
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // Hide system cursor while in destruction mode on desk/under-desk
  useEffect(() => {
    if (!isActive || !isZoomedOut) return;
    document.documentElement.classList.add("destruction-cursor-none");
    return () => {
      document.documentElement.classList.remove("destruction-cursor-none");
    };
  }, [isActive, isZoomedOut]);

  // Draw pixelated version of hammer.png into cursor canvas
  useEffect(() => {
    if (!isActive || !isZoomedOut) return;
    const canvas = cursorRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    };
    img.src = "/media/desk/hammer.png";
  }, [isActive, isZoomedOut]);

  // Track pointer for pixelated hammer cursor & gentle parallax on resting hammer
  useEffect(() => {
    if (!isActive || !isZoomedOut) return;

    const handlePointerMove = (e: PointerEvent) => {
      mousePosRef.current = { x: e.clientX, y: e.clientY };
      setIsCursorVisible(true);
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${e.clientX - 28}px, ${e.clientY - 12}px, 0)`;
      }
      if (heldHammerRef.current) {
        const px = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 18;
        const py = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 12;
        heldHammerRef.current.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
      }
    };

    const handlePointerLeave = () => {
      setIsCursorVisible(false);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerleave", handlePointerLeave);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, [isActive, isZoomedOut]);

  const showActiveUi = isActive && isZoomedOut;
  const hammerW = Math.min(680, Math.max(380, viewport.w * 0.44));
  const hammerH = hammerW * 0.75; // 2304x1728 = 4:3

  // Rest position on the right side of the screen
  const restLeft = viewport.w - hammerW * 0.94;
  const restTop = viewport.h - hammerH * 0.92;

  // Strike position aims hammerswing.png steel head (50.5% X, 45.5% Y) right at click point
  const isReady = swingState?.phase === "ready";
  const isStriking = swingState?.phase === "strike";
  const swingLeft = swingState ? swingState.targetX - hammerW * 0.505 : restLeft;
  const swingTop = swingState ? swingState.targetY - hammerH * 0.455 : restTop;
  const hammerTransition = isReady
    ? "none"
    : isStriking
    ? "left 55ms cubic-bezier(0.15, 0.95, 0.25, 1), top 55ms cubic-bezier(0.15, 0.95, 0.25, 1)"
    : "left 125ms cubic-bezier(0.32, 0, 0.2, 1), top 125ms cubic-bezier(0.32, 0, 0.2, 1)";

  const showCurtain = repairPhase !== "idle";
  const curtainOpaque =
    repairPhase === "fading-in" || repairPhase === "black";

  return (
    <>
      {showActiveUi && (
        <>
          {/* Points Meter HUD */}
          <div
            aria-live="polite"
            className="pointer-events-none select-none fixed top-4 left-4 z-[410] bg-zinc-950/90 border-2 border-white px-3.5 py-1.5 font-mono text-[#facc15] shadow-[4px_4px_0_rgba(0,0,0,0.85)]"
          >
            <div className="text-sm sm:text-base font-black tracking-wider">
              {points}/{maxPoints}
            </div>
            <div className="mt-1 pt-1 border-t border-white/25 text-[10px] sm:text-[11px] font-bold tracking-wider leading-tight text-zinc-200 space-y-0.5 tabular-nums">
              <div>
                TIME:{" "}
                <span className="text-[#facc15]">
                  {formatBestTime(displayedRunMs)}
                </span>
              </div>
              <div>
                PERSONAL:{" "}
                <span className="text-[#facc15]">
                  {formatBestTime(personalBestMs)}
                </span>
              </div>
              <div>
                GLOBAL:{" "}
                <span className="text-[#facc15]">
                  {formatBestTime(globalBestMs)}
                </span>
              </div>
            </div>
          </div>

          {/* 8-bit comic speech bubble repair prompt (rendered above CRT bezel & clamped inside viewport) */}
          {showRepairPrompt && repairPhase === "idle" && repairPromptAnchor && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                confirmRepair();
              }}
              style={{
                left: `${Math.max(16, Math.min(repairPromptAnchor.x - 42, viewport.w - 290)).toFixed(1)}px`,
                top: `${Math.max(72, repairPromptAnchor.y - 68).toFixed(1)}px`,
                boxShadow:
                  "0 -4px 0 0 #000, 0 4px 0 0 #000, -4px 0 0 0 #000, 4px 0 0 0 #000, 6px 6px 0 0 rgba(0,0,0,0.55)",
              }}
              className="pointer-events-auto fixed z-[415] bg-white hover:bg-[#fef08a] text-black px-3.5 py-2.5 font-mono text-[12px] sm:text-[13px] font-black uppercase tracking-wider leading-tight whitespace-nowrap cursor-pointer active:translate-y-[2px] transition-colors"
            >
              Call Michael to fix stuff?
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-[24%] -bottom-[10px] w-[10px] h-[10px] bg-white"
                style={{
                  boxShadow: "-4px 0 0 0 #000, 4px 0 0 0 #000, 0 4px 0 0 #000",
                }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-[18%] -bottom-[18px] w-[8px] h-[8px] bg-white"
                style={{
                  boxShadow:
                    "-3px 0 0 0 #000, 3px 0 0 0 #000, 0 3px 0 0 #000",
                }}
              />
            </button>
          )}

          {/* First-person held / swinging hammer */}
          <div
            ref={heldHammerRef}
            aria-hidden="true"
            className="pointer-events-none select-none fixed inset-0 z-[420] overflow-hidden will-change-transform"
          >
            <img
              src={
                isStriking
                  ? "/media/desk/hammerswing.png"
                  : "/media/desk/hammerhold.png"
              }
              alt=""
              draggable={false}
              style={{
                width: `${hammerW.toFixed(1)}px`,
                height: `${hammerH.toFixed(1)}px`,
                left: `${(isStriking ? swingLeft : restLeft).toFixed(1)}px`,
                top: `${(isStriking ? swingTop : restTop).toFixed(1)}px`,
                transition: hammerTransition,
              }}
              className="fixed max-w-none object-contain pointer-events-none select-none drop-shadow-[0_12px_22px_rgba(0,0,0,0.55)]"
            />
          </div>

          {/* Brief comic impact starburst flash at strike point */}
          {swingState && swingState.phase === "strike" && (
            <svg
              key={swingState.id}
              viewBox="0 0 80 80"
              aria-hidden="true"
              style={{
                left: `${swingState.targetX}px`,
                top: `${swingState.targetY}px`,
              }}
              className="destruction-impact-pop pointer-events-none select-none fixed z-[425] w-16 h-16"
            >
              <polygon
                points="40,2 49,24 72,14 58,34 78,44 54,48 64,72 42,56 32,78 28,54 6,58 22,40 4,22 28,28 24,4"
                fill="#fef08a"
                stroke="#ea580c"
                strokeWidth="3"
              />
            </svg>
          )}

          {/* Pixel-font floating score popups on stage transitions */}
          {scorePopups.map((popup) => (
            <div
              key={popup.id}
              aria-hidden="true"
              style={{
                left: `${Math.max(104, Math.min(popup.x, viewport.w - 104)).toFixed(1)}px`,
                top: `${Math.max(72, Math.min(popup.y, viewport.h - 48)).toFixed(1)}px`,
                textShadow:
                  "-2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 2px 2px 0 #000, 0 4px 0 #000",
              }}
              className="destruction-score-pop font-pixel pointer-events-none select-none fixed z-[430] flex flex-col items-center text-center leading-none whitespace-nowrap"
            >
              {popup.callout && (
                <span className="text-[#ff453a] text-[12px] sm:text-[15px] mb-1.5 tracking-wider">
                  {popup.callout}
                </span>
              )}
              <span
                className={`text-[#fde047] ${
                  popup.isStage2
                    ? "text-[18px] sm:text-[22px]"
                    : "text-[16px] sm:text-[20px]"
                }`}
              >
                +{popup.points}
              </span>
            </div>
          ))}

          {/* Pixelated hammer cursor */}
          <canvas
            ref={cursorRef}
            width={24}
            height={24}
            aria-hidden="true"
            style={{
              opacity: isCursorVisible ? 1 : 0,
              willChange: "transform",
            }}
            className="pointer-events-none select-none fixed top-0 left-0 z-[9998] w-10 h-10 [image-rendering:pixelated] drop-shadow-[0_2px_2px_rgba(0,0,0,0.65)]"
          />
        </>
      )}

      {/* Fade-to-black repair curtain */}
      {showCurtain && (
        <div
          aria-hidden="true"
          className={`fixed inset-0 z-[10000] bg-black transition-opacity duration-[600ms] ease-in-out ${
            curtainOpaque
              ? "opacity-100 pointer-events-auto"
              : "opacity-0 pointer-events-none"
          }`}
        />
      )}
    </>
  );
}
