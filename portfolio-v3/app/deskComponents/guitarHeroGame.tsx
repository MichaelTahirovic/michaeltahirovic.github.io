"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { createPortal } from "react-dom";
import type { LeaderboardEntry } from "@/app/api/guitar-leaderboard/route";
import { useHiddenMusicUnlocked } from "@/app/_computerScreen/utils/hiddenMusicStore";
import {
  GUITAR_GEOMETRY,
  GUITAR_SONGS,
  LANE_CONFIGS,
  formatSongDuration,
  getGradeForAccuracy,
  type GuitarSongChart,
  type GuitarSongId,
} from "./guitarHeroCharts";
import GuitarRecordCarousel from "./guitarRecordCarousel";

export interface GuitarRestingPose {
  centerX: number;
  centerY: number;
  /** True unrotated rendered width of the guitar element in px. */
  width: number;
}

type TransitionStage = "entering-start" | "active" | "exiting";
type GamePhase = "menu" | "countdown" | "playing" | "results";
type JudgementKind = "PERFECT" | "GOOD" | "MISS";

interface HudSnapshot {
  score: number;
  streak: number;
  maxStreak: number;
  multiplier: number;
  perfect: number;
  good: number;
  miss: number;
  accuracy: number;
  elapsedSec: number;
  countdownLabel: string;
}

interface BurstEffect {
  lane: number;
  color: string;
  lightColor: string;
  bornAt: number;
  kind: "PERFECT" | "GOOD";
}

interface JudgementEffect {
  text: string;
  color: string;
  bornAt: number;
}

const APPROACH_TIME = 1.85;
const COUNTDOWN_DURATION = 1.8;
const PERFECT_WINDOW = 0.09;
const GOOD_WINDOW = 0.175;
const AUTO_MISS_THRESHOLD = 0.185;
const HIGHWAY_TOP_SCALE = 0.52;
const DIVIDER_PCTS = [24.89, 27.45, 30.0, 32.55, 35.11, 37.39] as const;
const LOCAL_LB_KEY = "mtos:guitar-hero-leaderboard:v1";
const LOCAL_NAME_KEY = "mtos:guitar-hero-player-name";
const MAX_LOCAL_ENTRIES = 120;

const INITIAL_HUD: HudSnapshot = {
  score: 0,
  streak: 0,
  maxStreak: 0,
  multiplier: 1,
  perfect: 0,
  good: 0,
  miss: 0,
  accuracy: 100,
  elapsedSec: 0,
  countdownLabel: "3",
};

const DIFFICULTY_STYLES: Record<GuitarSongChart["difficulty"], string> = {
  EASY: "border-emerald-400/70 bg-emerald-500/20 text-emerald-200",
  MEDIUM: "border-purple-400/80 bg-purple-500/25 text-purple-200",
  HARD: "border-rose-400/70 bg-rose-500/20 text-rose-200",
};

const GRADE_STYLES: Record<LeaderboardEntry["grade"], string> = {
  S: "text-purple-200 border-purple-400 bg-purple-500/25",
  A: "text-emerald-300 border-emerald-400/60 bg-emerald-500/15",
  B: "text-sky-300 border-sky-400/60 bg-sky-500/15",
  C: "text-amber-300 border-amber-400/60 bg-amber-500/15",
  D: "text-rose-300 border-rose-400/60 bg-rose-500/15",
};

const emptySubscribe = () => () => {};

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function getMultiplier(streak: number): number {
  if (streak >= 30) return 4;
  if (streak >= 20) return 3;
  if (streak >= 10) return 2;
  return 1;
}

function calcAccuracy(perfect: number, good: number, miss: number): number {
  const total = perfect + good + miss;
  if (total === 0) return 100;
  return Math.round(((perfect + good * 0.75) / total) * 1000) / 10;
}

function sortLeaderboard(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries].sort(
    (a, b) =>
      b.score - a.score ||
      b.accuracy - a.accuracy ||
      b.maxStreak - a.maxStreak ||
      a.createdAt.localeCompare(b.createdAt)
  );
}

function mergeLeaderboards(
  primary: LeaderboardEntry[],
  secondary: LeaderboardEntry[]
): LeaderboardEntry[] {
  const byId = new Map<string, LeaderboardEntry>();
  for (const item of [...primary, ...secondary]) {
    if (item && typeof item.id === "string" && !byId.has(item.id)) {
      byId.set(item.id, item);
    }
  }
  return sortLeaderboard(Array.from(byId.values())).slice(0, MAX_LOCAL_ENTRIES);
}

function readLocalLeaderboard(): LeaderboardEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_LB_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return sortLeaderboard(
      parsed.filter(
        (item): item is LeaderboardEntry =>
          Boolean(item) &&
          typeof item === "object" &&
          typeof (item as LeaderboardEntry).id === "string" &&
          typeof (item as LeaderboardEntry).name === "string" &&
          typeof (item as LeaderboardEntry).songId === "string" &&
          typeof (item as LeaderboardEntry).score === "number" &&
          typeof (item as LeaderboardEntry).accuracy === "number" &&
          typeof (item as LeaderboardEntry).maxStreak === "number"
      )
    ).slice(0, MAX_LOCAL_ENTRIES);
  } catch {
    return [];
  }
}

function writeLocalLeaderboard(entries: LeaderboardEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      LOCAL_LB_KEY,
      JSON.stringify(sortLeaderboard(entries).slice(0, MAX_LOCAL_ENTRIES))
    );
  } catch {
    // Ignore storage quota errors
  }
}

function readLocalPlayerName(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(LOCAL_NAME_KEY) ?? "";
  } catch {
    return "";
  }
}

function writeLocalPlayerName(name: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_NAME_KEY, name);
  } catch {
    // Ignore storage errors
  }
}

function getLaneFromKeyboardEvent(e: KeyboardEvent): number {
  for (let i = 0; i < LANE_CONFIGS.length; i++) {
    const lane = LANE_CONFIGS[i];
    if (
      e.code === lane.code ||
      e.code === lane.numpadCode ||
      e.key === lane.key
    ) {
      return i;
    }
  }
  return -1;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

function GuitarHeroOverlay({
  initialPose,
  getRestingPose,
  onClose,
}: {
  initialPose: GuitarRestingPose | null;
  getRestingPose: () => GuitarRestingPose | null;
  onClose: () => void;
}) {
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== "undefined" ? window.innerWidth : 1280,
    h: typeof window !== "undefined" ? window.innerHeight : 720,
  }));
  const [stage, setStage] = useState<TransitionStage>("entering-start");
  const [targetPose, setTargetPose] = useState<GuitarRestingPose | null>(
    initialPose
  );
  const [phase, setPhase] = useState<GamePhase>("menu");
  const [selectedSongId, setSelectedSongId] =
    useState<GuitarSongId>("game-8-bit");
  const [lbScope, setLbScope] = useState<"song" | "all">("song");
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() =>
    readLocalLeaderboard()
  );
  const [lbStorage, setLbStorage] = useState<"server" | "local">("local");
  const [lbLoading, setLbLoading] = useState(true);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [pressedLanes, setPressedLanes] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
  ]);
  const [playerName, setPlayerName] = useState(() => readLocalPlayerName());
  const [saveState, setSaveState] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [saveError, setSaveError] = useState("");
  const [savedEntryId, setSavedEntryId] = useState<string | null>(null);
  const [isStrumming, setIsStrumming] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fretButtonRefs = useRef<(HTMLButtonElement | null)[]>([
    null,
    null,
    null,
    null,
    null,
  ]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const missAudioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const strumFlashAtRef = useRef(0);

  const phaseRef = useRef<GamePhase>("menu");
  const selectedSongRef = useRef<GuitarSongChart>(GUITAR_SONGS[1]);
  const pressedLanesRef = useRef<boolean[]>([
    false,
    false,
    false,
    false,
    false,
  ]);
  const noteStatesRef = useRef<Uint8Array>(new Uint8Array(0)); // 0=pending, 1=hit, 2=missed
  const scoreRef = useRef(0);
  const streakRef = useRef(0);
  const maxStreakRef = useRef(0);
  const perfectRef = useRef(0);
  const goodRef = useRef(0);
  const missRef = useRef(0);
  const songTimeRef = useRef(0);
  const lastFrameTimeRef = useRef(0);
  const countdownElapsedRef = useRef(0);
  const audioStartedRef = useRef(false);
  const lastHudPushRef = useRef(0);
  const lastCountdownLabelRef = useRef("3");
  const burstsRef = useRef<BurstEffect[]>([]);
  const judgementRef = useRef<JudgementEffect | null>(null);
  const flashLanesRef = useRef<number[]>([0, 0, 0, 0, 0]);
  const isClosingRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);
  const getRestingPoseRef = useRef(getRestingPose);
  const onCloseRef = useRef(onClose);

  const isHiddenMusicUnlocked = useHiddenMusicUnlocked();
  const availableSongs = useMemo(
    () =>
      isHiddenMusicUnlocked
        ? GUITAR_SONGS
        : GUITAR_SONGS.filter((s) => !s.hidden),
    [isHiddenMusicUnlocked]
  );

  const selectedSong = useMemo(
    () =>
      availableSongs.find((s) => s.id === selectedSongId) ?? availableSongs[0],
    [availableSongs, selectedSongId]
  );
  const availableSongsRef = useRef<readonly GuitarSongChart[]>(availableSongs);

  useEffect(() => {
    availableSongsRef.current = availableSongs;
  }, [availableSongs]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    selectedSongRef.current = selectedSong;
  }, [selectedSong]);

  useEffect(() => {
    getRestingPoseRef.current = getRestingPose;
  }, [getRestingPose]);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Compute 180deg-rotated horizontal guitar placement so the 5 top-of-neck buttons are centered at screen bottom
  const layout = useMemo(() => {
    const maxByButtons = (viewport.w * 0.88) / 0.125;
    const guitarW = Math.min(
      maxByButtons,
      Math.max(1600, Math.min(2550, viewport.w * 1.62))
    );
    const guitarH = guitarW / GUITAR_GEOMETRY.ASPECT;
    const buttonsW = guitarW * (GUITAR_GEOMETRY.FRETS_WIDTH_PCT / 100);
    const neckH = guitarH * (GUITAR_GEOMETRY.NECK_HEIGHT_PCT / 100);
    const targetCenterX = viewport.w / 2;
    const targetCenterY = viewport.h - Math.max(54, neckH * 0.62);
    const neckTopY = targetCenterY - neckH / 2;
    const guitarLeft =
      targetCenterX - guitarW * (GUITAR_GEOMETRY.FRETS_CENTER_X_PCT / 100);
    const guitarTop =
      targetCenterY - guitarH * (GUITAR_GEOMETRY.NECK_CENTER_Y_PCT / 100);
    const highwayTopY = Math.max(72, viewport.h * 0.11);
    const dividerBottomXs = DIVIDER_PCTS.map(
      (pct) => guitarLeft + guitarW * (pct / 100)
    );
    const laneBottomXs = LANE_CONFIGS.map(
      (lane) => guitarLeft + guitarW * (lane.centerXPct / 100)
    );
    const laneWidths = LANE_CONFIGS.map(
      (lane) => guitarW * (lane.fretWidthPct / 100)
    );

    return {
      guitarW,
      guitarH,
      buttonsW,
      neckH,
      neckTopY,
      targetCenterX,
      targetCenterY,
      guitarLeft,
      guitarTop,
      highwayTopY,
      dividerBottomXs,
      laneBottomXs,
      laneWidths,
    };
  }, [viewport]);

  const layoutRef = useRef(layout);
  useEffect(() => {
    layoutRef.current = layout;
  }, [layout]);

  const guitarTransform = useMemo(() => {
    if (stage === "active" || !targetPose) {
      return "translate3d(0px, 0px, 0px) scale(1) rotate(0deg)";
    }
    const playCenterX = layout.guitarLeft + layout.guitarW / 2;
    const playCenterY = layout.guitarTop + layout.guitarH / 2;
    const dx = targetPose.centerX - playCenterX;
    const dy = targetPose.centerY - playCenterY;
    const scale = clamp(targetPose.width / layout.guitarW, 0.15, 1.5);
    // 180deg (img flip) + 120deg = 300deg === -60deg (matches resting under-desk angle)
    return `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0px) scale(${scale.toFixed(4)}) rotate(120deg)`;
  }, [stage, targetPose, layout]);

  const guitarTransition =
    stage === "entering-start"
      ? "none"
      : stage === "active"
      ? "transform 760ms cubic-bezier(0.22, 1, 0.36, 1)"
      : "transform 700ms cubic-bezier(0.4, 0, 0.2, 1)";

  const playMissClunk = useCallback(() => {
    try {
      const win = window as typeof globalThis & {
        webkitAudioContext?: typeof AudioContext;
      };
      const AudioCtx = win.AudioContext ?? win.webkitAudioContext;
      if (!AudioCtx) return;

      let ctx = missAudioCtxRef.current;
      if (!ctx) {
        ctx = new AudioCtx();
        missAudioCtxRef.current = ctx;
      }
      if (ctx.state === "suspended") {
        void ctx.resume().catch(() => {});
      }

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(118, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.08);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    } catch {
      // Ignore audio errors
    }
  }, []);

  const stopSongAudio = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      try {
        audio.currentTime = 0;
      } catch {
        // Ignore if metadata is not yet loaded
      }
    }
    audioStartedRef.current = false;
  }, []);

  const pushHudSnapshot = useCallback((overrideLabel?: string) => {
    const perfect = perfectRef.current;
    const good = goodRef.current;
    const miss = missRef.current;
    const streak = streakRef.current;
    setHud({
      score: scoreRef.current,
      streak,
      maxStreak: maxStreakRef.current,
      multiplier: getMultiplier(streak),
      perfect,
      good,
      miss,
      accuracy: calcAccuracy(perfect, good, miss),
      elapsedSec: Math.max(0, songTimeRef.current),
      countdownLabel: overrideLabel ?? lastCountdownLabelRef.current,
    });
  }, []);

  const finishSong = useCallback(() => {
    if (phaseRef.current === "results") return;
    const song = selectedSongRef.current;
    const states = noteStatesRef.current;
    for (let i = 0; i < song.notes.length; i++) {
      if (states[i] === 0) {
        states[i] = 2;
        missRef.current += 1;
      }
    }
    stopSongAudio();
    phaseRef.current = "results";
    setPhase("results");
    setSaveState("idle");
    setSaveError("");
    setSavedEntryId(null);
    pushHudSnapshot("");
  }, [pushHudSnapshot, stopSongAudio]);

  const registerJudgement = useCallback(
    (kind: JudgementKind, lane: number, now: number) => {
      if (kind === "PERFECT") {
        perfectRef.current += 1;
        streakRef.current += 1;
        if (streakRef.current > maxStreakRef.current) {
          maxStreakRef.current = streakRef.current;
        }
        const mult = getMultiplier(streakRef.current);
        scoreRef.current += 100 * mult;
        const cfg = LANE_CONFIGS[lane];
        burstsRef.current.push({
          lane,
          color: cfg.color,
          lightColor: cfg.lightColor,
          bornAt: now,
          kind: "PERFECT",
        });
        flashLanesRef.current[lane] = now;
        judgementRef.current = {
          text: "PERFECT!",
          color: "#e9d5ff",
          bornAt: now,
        };
      } else if (kind === "GOOD") {
        goodRef.current += 1;
        streakRef.current += 1;
        if (streakRef.current > maxStreakRef.current) {
          maxStreakRef.current = streakRef.current;
        }
        const mult = getMultiplier(streakRef.current);
        scoreRef.current += 60 * mult;
        const cfg = LANE_CONFIGS[lane];
        burstsRef.current.push({
          lane,
          color: cfg.color,
          lightColor: cfg.lightColor,
          bornAt: now,
          kind: "GOOD",
        });
        flashLanesRef.current[lane] = now;
        judgementRef.current = {
          text: "GOOD",
          color: "#93c5fd",
          bornAt: now,
        };
      } else {
        missRef.current += 1;
        streakRef.current = 0;
        judgementRef.current = {
          text: "MISS",
          color: "#fda4af",
          bornAt: now,
        };
      }
      pushHudSnapshot();
    },
    [pushHudSnapshot]
  );

  const triggerStrum = useCallback(() => {
    const now = performance.now();
    strumFlashAtRef.current = now;

    if (phaseRef.current !== "playing" && phaseRef.current !== "countdown") {
      return;
    }

    const song = selectedSongRef.current;
    const states = noteStatesRef.current;
    const songTime = songTimeRef.current;

    const heldLanes: number[] = [];
    for (let l = 0; l < 5; l++) {
      if (pressedLanesRef.current[l]) heldLanes.push(l);
    }

    // Find the earliest pending note group within the strum timing window
    let firstIdx = -1;
    for (let i = 0; i < song.notes.length; i++) {
      if (states[i] !== 0) continue;
      const note = song.notes[i];
      if (note.time - songTime > GOOD_WINDOW) break;
      if (Math.abs(note.time - songTime) <= GOOD_WINDOW) {
        firstIdx = i;
        break;
      }
    }

    if (firstIdx !== -1) {
      const targetTime = song.notes[firstIdx].time;
      const groupIndices: number[] = [];
      const groupLanes: number[] = [];

      for (let i = firstIdx; i < song.notes.length; i++) {
        if (states[i] !== 0) continue;
        const note = song.notes[i];
        if (note.time - targetTime > 0.01) break;
        groupIndices.push(i);
        groupLanes.push(note.lane);
      }

      let matched = false;
      if (groupLanes.length >= 2) {
        // Chord: require exact set of held frets
        matched =
          heldLanes.length === groupLanes.length &&
          groupLanes.every((lane) => pressedLanesRef.current[lane]);
      } else {
        // Single note: highest held fret matches the note's lane (forgiving lower holds)
        matched =
          heldLanes.length > 0 &&
          heldLanes[heldLanes.length - 1] === groupLanes[0];
      }

      if (matched) {
        const absDt = Math.abs(targetTime - songTime);
        const kind: "PERFECT" | "GOOD" =
          absDt <= PERFECT_WINDOW ? "PERFECT" : "GOOD";

        for (let k = 0; k < groupIndices.length; k++) {
          const noteIdx = groupIndices[k];
          const lane = groupLanes[k];
          states[noteIdx] = 1;
          if (kind === "PERFECT") {
            perfectRef.current += 1;
          } else {
            goodRef.current += 1;
          }
          streakRef.current += 1;
          if (streakRef.current > maxStreakRef.current) {
            maxStreakRef.current = streakRef.current;
          }
          const mult = getMultiplier(streakRef.current);
          scoreRef.current += (kind === "PERFECT" ? 100 : 60) * mult;
          const cfg = LANE_CONFIGS[lane];
          burstsRef.current.push({
            lane,
            color: cfg.color,
            lightColor: cfg.lightColor,
            bornAt: now,
            kind,
          });
          flashLanesRef.current[lane] = now;
        }

        judgementRef.current = {
          text: kind === "PERFECT" ? "PERFECT!" : "GOOD",
          color: kind === "PERFECT" ? "#e9d5ff" : "#93c5fd",
          bornAt: now,
        };
        pushHudSnapshot();
        return;
      }
    }

    if (phaseRef.current === "playing") {
      playMissClunk();
      registerJudgement("MISS", heldLanes[0] ?? 2, now);
    }
  }, [playMissClunk, pushHudSnapshot, registerJudgement]);

  const setLanePressed = useCallback((lane: number, down: boolean) => {
    if (pressedLanesRef.current[lane] === down) return;
    pressedLanesRef.current[lane] = down;
    setPressedLanes([...pressedLanesRef.current]);
  }, []);

  const startSong = useCallback(
    (songToPlay?: GuitarSongChart) => {
      const target = songToPlay ?? selectedSongRef.current;
      if (songToPlay && songToPlay.id !== selectedSongRef.current.id) {
        setSelectedSongId(songToPlay.id);
        selectedSongRef.current = songToPlay;
      }
      // Prevent Space from re-activating whichever button started/restarted the song
      const activeEl = document.activeElement;
      if (activeEl instanceof HTMLElement) {
        activeEl.blur();
      }
      stopSongAudio();

      const audio = audioRef.current;
      if (audio) {
        const absoluteSrc = new URL(target.src, window.location.href).href;
        if (audio.src !== absoluteSrc) {
          audio.src = target.src;
          audio.load();
        }
        audio.volume = 0.72;
        try {
          audio.currentTime = 0;
        } catch {
          // Ignore if metadata not loaded
        }
      }

      noteStatesRef.current = new Uint8Array(target.notes.length);
      scoreRef.current = 0;
      streakRef.current = 0;
      maxStreakRef.current = 0;
      perfectRef.current = 0;
      goodRef.current = 0;
      missRef.current = 0;
      songTimeRef.current = -COUNTDOWN_DURATION;
      countdownElapsedRef.current = 0;
      audioStartedRef.current = false;
      lastFrameTimeRef.current = performance.now();
      lastHudPushRef.current = 0;
      lastCountdownLabelRef.current = "3";
      burstsRef.current = [];
      judgementRef.current = null;
      flashLanesRef.current = [0, 0, 0, 0, 0];
      setSaveState("idle");
      setSaveError("");
      setSavedEntryId(null);

      phaseRef.current = "countdown";
      setPhase("countdown");
      pushHudSnapshot("3");
    },
    [pushHudSnapshot, stopSongAudio]
  );

  const returnToMenu = useCallback(() => {
    stopSongAudio();
    phaseRef.current = "menu";
    setPhase("menu");
    burstsRef.current = [];
    judgementRef.current = null;
  }, [stopSongAudio]);

  const beginClose = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    stopSongAudio();
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    phaseRef.current = "menu";
    setPhase("menu");
    burstsRef.current = [];
    judgementRef.current = null;
    const livePose = getRestingPoseRef.current();
    if (livePose) {
      setTargetPose(livePose);
    }
    setStage("exiting");
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      onCloseRef.current();
    }, 720);
  }, [stopSongAudio]);

  // Mount lifecycle: pause desktop record player, double-rAF animate guitar from under-desk, listen for resize
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("mtos:shred-mode", { detail: { active: true } })
    );
    let innerFrameId = 0;
    const outerFrameId = window.requestAnimationFrame(() => {
      innerFrameId = window.requestAnimationFrame(() => {
        if (!isClosingRef.current) {
          setStage("active");
        }
      });
    });
    const handleResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.cancelAnimationFrame(outerFrameId);
      if (innerFrameId) {
        window.cancelAnimationFrame(innerFrameId);
      }
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      window.removeEventListener("resize", handleResize);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      stopSongAudio();
      if (missAudioCtxRef.current) {
        void missAudioCtxRef.current.close().catch(() => {});
        missAudioCtxRef.current = null;
      }
      window.dispatchEvent(
        new CustomEvent("mtos:shred-mode", { detail: { active: false } })
      );
    };
  }, [stopSongAudio]);

  // Fetch persistent leaderboard on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/guitar-leaderboard", {
          cache: "no-store",
        });
        if (!res.ok) throw new Error("Failed");
        const data = (await res.json()) as {
          entries?: LeaderboardEntry[];
        };
        if (cancelled) return;
        const serverEntries = Array.isArray(data.entries) ? data.entries : [];
        const merged = mergeLeaderboards(serverEntries, readLocalLeaderboard());
        setLeaderboard(merged);
        writeLocalLeaderboard(merged);
        setLbStorage("server");
      } catch {
        if (cancelled) return;
        setLeaderboard(readLocalLeaderboard());
        setLbStorage("local");
      } finally {
        if (!cancelled) setLbLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Global keyboard bindings: hold 1-5 frets, Space to strum, Esc to exit, R to quick-restart
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        beginClose();
        return;
      }
      if (isClosingRef.current || isEditableElement(e.target)) return;

      if (e.code === "Space" || e.key === " ") {
        e.preventDefault();
        if (!e.repeat) {
          setIsStrumming(true);
          triggerStrum();
        }
        return;
      }

      const lane = getLaneFromKeyboardEvent(e);
      if (lane !== -1) {
        e.preventDefault();
        if (!e.repeat) {
          setLanePressed(lane, true);
        }
        return;
      }

      if (phaseRef.current === "menu") {
        const songs = availableSongsRef.current;
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          const idx = songs.findIndex(
            (s) => s.id === selectedSongRef.current.id
          );
          if (idx > 0) {
            setSelectedSongId(songs[idx - 1].id);
          }
          return;
        }
        if (e.key === "ArrowRight") {
          e.preventDefault();
          const idx = songs.findIndex(
            (s) => s.id === selectedSongRef.current.id
          );
          if (idx !== -1 && idx < songs.length - 1) {
            setSelectedSongId(songs[idx + 1].id);
          }
          return;
        }
        if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) {
          e.preventDefault();
          startSong();
          return;
        }
      }

      if (
        (e.key === "r" || e.key === "R") &&
        (phaseRef.current === "playing" || phaseRef.current === "results")
      ) {
        e.preventDefault();
        startSong();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.key === " ") {
        if (!isClosingRef.current && !isEditableElement(e.target)) {
          e.preventDefault();
        }
        setIsStrumming(false);
        return;
      }

      const lane = getLaneFromKeyboardEvent(e);
      if (lane !== -1) {
        setLanePressed(lane, false);
      }
    };

    const handleBlur = () => {
      pressedLanesRef.current = [false, false, false, false, false];
      setPressedLanes([false, false, false, false, false]);
      setIsStrumming(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
    };
  }, [beginClose, setLanePressed, startSong, triggerStrum]);

  // 60fps Canvas highway loop (runs only during countdown and playing)
  useEffect(() => {
    if (phase !== "countdown" && phase !== "playing") return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    lastFrameTimeRef.current = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.06, Math.max(0, (now - lastFrameTimeRef.current) / 1000));
      lastFrameTimeRef.current = now;

      const song = selectedSongRef.current;
      const audio = audioRef.current;

      if (phaseRef.current === "countdown") {
        countdownElapsedRef.current += dt;
        const remaining = COUNTDOWN_DURATION - countdownElapsedRef.current;
        songTimeRef.current = -Math.max(0, remaining);

        const nextLabel =
          remaining > 1.25
            ? "3"
            : remaining > 0.7
            ? "2"
            : remaining > 0.18
            ? "1"
            : "SHRED!";

        if (nextLabel !== lastCountdownLabelRef.current) {
          lastCountdownLabelRef.current = nextLabel;
          pushHudSnapshot(nextLabel);
        }

        if (remaining <= 0 && !audioStartedRef.current) {
          audioStartedRef.current = true;
          songTimeRef.current = 0;
          phaseRef.current = "playing";
          setPhase("playing");
          if (audio) {
            void audio.play().catch(() => {});
          }
          pushHudSnapshot("");
        }
      } else if (phaseRef.current === "playing") {
        if (audio && audio.ended) {
          finishSong();
          return;
        }
        if (audio && !audio.paused && audio.readyState >= 2) {
          const targetTime = audio.currentTime;
          const predicted = songTimeRef.current + dt;
          if (Math.abs(targetTime - predicted) > 0.12) {
            songTimeRef.current = targetTime;
          } else {
            songTimeRef.current = predicted + (targetTime - predicted) * 0.35;
          }
        } else {
          songTimeRef.current += dt;
        }

        // Auto-miss notes that passed the hit line
        const states = noteStatesRef.current;
        let missedAny = false;
        for (let i = 0; i < song.notes.length; i++) {
          if (states[i] !== 0) continue;
          const note = song.notes[i];
          if (songTimeRef.current - note.time > AUTO_MISS_THRESHOLD) {
            states[i] = 2;
            missRef.current += 1;
            streakRef.current = 0;
            missedAny = true;
          } else if (note.time - songTimeRef.current > 0) {
            break;
          }
        }
        if (missedAny) {
          judgementRef.current = {
            text: "MISS",
            color: "#fda4af",
            bornAt: now,
          };
          pushHudSnapshot();
        } else if (now - lastHudPushRef.current > 120) {
          lastHudPushRef.current = now;
          pushHudSnapshot();
        }

        if (songTimeRef.current >= song.durationSec - 0.15) {
          finishSong();
          return;
        }
      }

      // Render highway at crisp DPR locked to live DOM positions of the 5 fret buttons
      const canvasRect = canvas.getBoundingClientRect();
      const cw = Math.max(1, canvasRect.width);
      const ch = Math.max(1, canvasRect.height);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const targetW = Math.round(cw * dpr);
      const targetH = Math.round(ch * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(canvas.width / cw, 0, 0, canvas.height / ch, 0, 0);
      ctx.clearRect(0, 0, cw, ch);

      const lay = layoutRef.current;
      const topY = lay.highwayTopY;
      const liveRects = fretButtonRefs.current.map(
        (el) => el?.getBoundingClientRect() ?? null
      );
      const hasAllRects = liveRects.every((r) => r !== null && r.width > 0);

      let divXs: readonly number[];
      let laneCenterXs: readonly number[];
      let laneWidths: readonly number[];
      let neckTopY: number;
      let botY: number;
      let cx: number;

      if (hasAllRects) {
        const rects = liveRects as DOMRect[];
        divXs = [
          rects[0].left,
          rects[1].left,
          rects[2].left,
          rects[3].left,
          rects[4].left,
          rects[4].right,
        ].map((x) => x - canvasRect.left);
        laneCenterXs = rects.map(
          (r) => r.left + r.width / 2 - canvasRect.left
        );
        laneWidths = rects.map((r) => r.width);
        neckTopY = rects[0].top - canvasRect.top;
        botY = rects[0].top + rects[0].height / 2 - canvasRect.top;
        cx = (divXs[0] + divXs[5]) / 2;
      } else {
        divXs = lay.dividerBottomXs;
        laneCenterXs = lay.laneBottomXs;
        laneWidths = lay.laneWidths;
        neckTopY = lay.neckTopY;
        botY = lay.targetCenterY;
        cx = lay.targetCenterX;
      }

      const hSpan = Math.max(100, botY - topY);
      const neckTopDepth = clamp((neckTopY - topY) / hSpan, 0.2, 0.99);
      const leftEdgeBotX = divXs[0];
      const rightEdgeBotX = divXs[5];

      // Reach 100% of fret button width at neckTopY so notes drop straight down each key center
      const taperAt = (depth: number) => {
        const t = clamp(depth / neckTopDepth, 0, 1);
        return HIGHWAY_TOP_SCALE + (1 - HIGHWAY_TOP_SCALE) * t;
      };
      const xAt = (botX: number, depth: number) =>
        cx + (botX - cx) * taperAt(depth);
      const yAt = (depth: number) => topY + depth * hSpan;

      // Highway deck backdrop (stops seamlessly at top edge of the guitar neck so 1-5 stay crisp)
      const deckGrad = ctx.createLinearGradient(0, topY, 0, neckTopY);
      deckGrad.addColorStop(0, "rgba(6, 10, 24, 0.22)");
      deckGrad.addColorStop(0.2, "rgba(7, 11, 24, 0.80)");
      deckGrad.addColorStop(1, "rgba(10, 14, 28, 0.92)");

      ctx.beginPath();
      ctx.moveTo(xAt(leftEdgeBotX, 0) - 8, topY);
      ctx.lineTo(xAt(rightEdgeBotX, 0) + 8, topY);
      ctx.lineTo(xAt(rightEdgeBotX, neckTopDepth) + 10, neckTopY);
      ctx.lineTo(xAt(leftEdgeBotX, neckTopDepth) - 10, neckTopY);
      ctx.closePath();
      ctx.fillStyle = deckGrad;
      ctx.fill();

      // Side glowing highway rails aligned to exact left/right fret edges
      ctx.lineWidth = 3;
      const railGrad = ctx.createLinearGradient(0, topY, 0, neckTopY);
      railGrad.addColorStop(0, "rgba(161, 161, 170, 0.12)");
      railGrad.addColorStop(0.35, "rgba(192, 132, 252, 0.55)");
      railGrad.addColorStop(1, "rgba(228, 228, 231, 0.9)");
      ctx.strokeStyle = railGrad;

      ctx.beginPath();
      ctx.moveTo(xAt(leftEdgeBotX, 0) - 6, topY);
      ctx.lineTo(xAt(leftEdgeBotX, neckTopDepth) - 8, neckTopY);
      ctx.moveTo(xAt(rightEdgeBotX, 0) + 6, topY);
      ctx.lineTo(xAt(rightEdgeBotX, neckTopDepth) + 8, neckTopY);
      ctx.stroke();

      // Exact 6 lane divider rays aligned to the 5 actual fret dividers on the neck
      ctx.lineWidth = 1.25;
      for (let i = 0; i <= 5; i++) {
        const bx = divXs[i];
        ctx.beginPath();
        ctx.moveTo(xAt(bx, 0), topY);
        ctx.lineTo(xAt(bx, neckTopDepth), neckTopY);
        ctx.strokeStyle =
          i === 0 || i === 5
            ? "rgba(255,255,255,0.28)"
            : "rgba(255,255,255,0.14)";
        ctx.stroke();
      }

      // Held-fret and hit-flash glow strips directly aligned to each lane's fret bounds
      for (let i = 0; i < 5; i++) {
        const cfg = LANE_CONFIGS[i];
        const isDown = pressedLanesRef.current[i];
        const flashAge = now - flashLanesRef.current[i];
        const flashAlpha =
          flashAge < 220 ? (1 - flashAge / 220) * 0.34 : 0;

        if (isDown || flashAlpha > 0) {
          const lBot = divXs[i];
          const rBot = divXs[i + 1];
          const startD = 0.14;
          const tlY = yAt(startD);

          const stripGrad = ctx.createLinearGradient(0, tlY, 0, neckTopY);
          stripGrad.addColorStop(0, "rgba(0,0,0,0)");
          stripGrad.addColorStop(1, cfg.glow);

          ctx.save();
          ctx.globalAlpha = (isDown ? 0.3 : 0) + flashAlpha;
          ctx.fillStyle = stripGrad;
          ctx.beginPath();
          ctx.moveTo(xAt(lBot, startD), tlY);
          ctx.lineTo(xAt(rBot, startD), tlY);
          ctx.lineTo(xAt(rBot, neckTopDepth), neckTopY);
          ctx.lineTo(xAt(lBot, neckTopDepth), neckTopY);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      // Scrolling horizontal beat bars synced to song BPM
      const beatPeriod = 60 / song.bpm;
      const firstBeatIndex = Math.max(
        0,
        Math.floor(songTimeRef.current / beatPeriod)
      );
      ctx.lineWidth = 1;
      for (let b = firstBeatIndex; ; b++) {
        const beatTime = b * beatPeriod;
        const dtBeat = beatTime - songTimeRef.current;
        if (dtBeat > APPROACH_TIME) break;
        const prog = 1 - dtBeat / APPROACH_TIME;
        if (prog < 0) continue;
        const d = Math.pow(clamp(prog, 0, 1.1), 1.48);
        if (d > neckTopDepth) continue;
        const y = yAt(d);
        const isMeasure = b % 4 === 0;
        ctx.strokeStyle = isMeasure
          ? `rgba(255,255,255,${(0.06 + d * 0.28).toFixed(3)})`
          : `rgba(255,255,255,${(0.03 + d * 0.12).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(xAt(leftEdgeBotX, d), y);
        ctx.lineTo(xAt(rightEdgeBotX, d), y);
        ctx.stroke();
      }

      // Strike bar at exact top edge of the guitar neck (pulses purple when Space is strummed)
      const strumAge = now - strumFlashAtRef.current;
      const strumGlow = strumAge < 150 ? 1 - strumAge / 150 : 0;
      ctx.save();
      ctx.strokeStyle =
        strumGlow > 0
          ? `rgba(192, 132, 252, ${(0.55 + strumGlow * 0.45).toFixed(3)})`
          : "rgba(212, 212, 216, 0.72)";
      ctx.lineWidth = 2.5 + strumGlow * 4.5;
      ctx.beginPath();
      ctx.moveTo(xAt(leftEdgeBotX, neckTopDepth) - 10, neckTopY);
      ctx.lineTo(xAt(rightEdgeBotX, neckTopDepth) + 10, neckTopY);
      ctx.stroke();
      ctx.restore();

      // Notes descending along their exact perspective lane rays straight onto each fret key
      const songTime = songTimeRef.current;
      const states = noteStatesRef.current;
      for (let i = 0; i < song.notes.length; i++) {
        if (states[i] !== 0) continue;
        const note = song.notes[i];
        const dtNote = note.time - songTime;
        if (dtNote > APPROACH_TIME) break;
        if (dtNote < -AUTO_MISS_THRESHOLD) continue;

        const prog = 1 - dtNote / APPROACH_TIME;
        if (prog < 0) continue;

        const depth = Math.pow(clamp(prog, 0, 1.15), 1.48);
        const cfg = LANE_CONFIGS[note.lane];
        const noteX = xAt(laneCenterXs[note.lane], depth);
        const noteY = yAt(depth);
        const rx = laneWidths[note.lane] * (0.22 + depth * 0.21);
        const ry = rx * 0.44;
        const fadeIn = prog < 0.12 ? prog / 0.12 : 1;
        const fadeOut =
          dtNote < -0.06 ? clamp(1 - (-dtNote - 0.06) / 0.13, 0, 1) : 1;

        ctx.save();
        ctx.globalAlpha = clamp(fadeIn * fadeOut, 0, 1);

        // Outer neon halo
        ctx.fillStyle = cfg.glow;
        ctx.beginPath();
        ctx.ellipse(noteX, noteY, rx * 1.24, ry * 1.38, 0, 0, Math.PI * 2);
        ctx.fill();

        // Dark plastic rim
        ctx.fillStyle = "#090b10";
        ctx.beginPath();
        ctx.ellipse(noteX, noteY + ry * 0.18, rx * 1.06, ry * 1.1, 0, 0, Math.PI * 2);
        ctx.fill();

        // Colored note puck
        const noteGrad = ctx.createRadialGradient(
          noteX,
          noteY - ry * 0.25,
          rx * 0.1,
          noteX,
          noteY,
          rx
        );
        noteGrad.addColorStop(0, "#ffffff");
        noteGrad.addColorStop(0.32, cfg.lightColor);
        noteGrad.addColorStop(0.75, cfg.color);
        noteGrad.addColorStop(1, "#111827");

        ctx.fillStyle = noteGrad;
        ctx.beginPath();
        ctx.ellipse(noteX, noteY, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        // White specular ring
        ctx.strokeStyle = "rgba(255,255,255,0.88)";
        ctx.lineWidth = Math.max(1.2, rx * 0.12);
        ctx.beginPath();
        ctx.ellipse(noteX, noteY, rx * 0.72, ry * 0.68, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
      }

      // Hit burst rings at exact fret button centers
      const aliveBursts: BurstEffect[] = [];
      for (const b of burstsRef.current) {
        const age = (now - b.bornAt) / 290;
        if (age >= 1) continue;
        aliveBursts.push(b);
        const bx = laneCenterXs[b.lane];
        const by = botY;
        const baseR = laneWidths[b.lane] * 0.52;
        const r = baseR * (0.75 + age * (b.kind === "PERFECT" ? 1.55 : 1.15));

        ctx.save();
        ctx.globalAlpha = (1 - age) * (b.kind === "PERFECT" ? 0.95 : 0.75);
        ctx.strokeStyle = b.kind === "PERFECT" ? "#fef9c3" : b.lightColor;
        ctx.lineWidth = (b.kind === "PERFECT" ? 5 : 3.5) * (1 - age * 0.6);
        ctx.beginPath();
        ctx.ellipse(bx, by, r, r * 0.52, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Core flash glow
        const g = ctx.createRadialGradient(bx, by, 0, bx, by, r * 0.85);
        g.addColorStop(0, b.lightColor);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.globalAlpha = (1 - age) * 0.55;
        ctx.beginPath();
        ctx.ellipse(bx, by, r * 0.85, r * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      burstsRef.current = aliveBursts;

      // Floating judgement popup above the neck
      const j = judgementRef.current;
      if (j) {
        const age = (now - j.bornAt) / 560;
        if (age < 1) {
          const jy = neckTopY - 46 - age * 34;
          ctx.save();
          ctx.globalAlpha = age < 0.15 ? age / 0.15 : 1 - (age - 0.15) / 0.85;
          ctx.font =
            '400 32px "Rocket Rinder", ui-sans-serif, system-ui, sans-serif';
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.lineWidth = 5;
          ctx.strokeStyle = "rgba(0,0,0,0.85)";
          ctx.strokeText(j.text, cx, jy);
          ctx.fillStyle = j.color;
          ctx.fillText(j.text, cx, jy);
          ctx.restore();
        } else {
          judgementRef.current = null;
        }
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [finishSong, phase, pushHudSnapshot]);

  const handleSaveScore = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saveState === "saving" || saveState === "saved") return;

    const trimmed = playerName.trim();
    if (trimmed.length < 1) {
      setSaveState("error");
      setSaveError("Enter your name first.");
      return;
    }

    setSaveState("saving");
    setSaveError("");
    writeLocalPlayerName(trimmed);

    const payload = {
      name: trimmed.slice(0, 24),
      songId: selectedSong.id,
      score: hud.score,
      accuracy: hud.accuracy,
      maxStreak: hud.maxStreak,
    };

    try {
      const res = await fetch("/api/guitar-leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(errBody?.error ?? "Unable to save score.");
      }
      const data = (await res.json()) as {
        entry: LeaderboardEntry;
        entries: LeaderboardEntry[];
      };
      const merged = mergeLeaderboards(data.entries, readLocalLeaderboard());
      setLeaderboard(merged);
      writeLocalLeaderboard(merged);
      setLbStorage("server");
      setSavedEntryId(data.entry.id);
      setSaveState("saved");
    } catch {
      // Fallback: persist locally so scores remain saved even offline/static
      const localEntry: LeaderboardEntry = {
        id:
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `local-${Date.now()}`,
        name: payload.name,
        songId: payload.songId,
        score: payload.score,
        accuracy: payload.accuracy,
        maxStreak: payload.maxStreak,
        grade: getGradeForAccuracy(payload.accuracy),
        createdAt: new Date().toISOString(),
      };
      const merged = mergeLeaderboards([localEntry], leaderboard);
      setLeaderboard(merged);
      writeLocalLeaderboard(merged);
      setLbStorage("local");
      setSavedEntryId(localEntry.id);
      setSaveState("saved");
    }
  };

  const visibleLeaderboard = useMemo(() => {
    const filtered =
      lbScope === "song"
        ? leaderboard.filter((entry) => entry.songId === selectedSong.id)
        : leaderboard.filter((entry) =>
            availableSongs.some((s) => s.id === entry.songId)
          );
    return sortLeaderboard(filtered).slice(0, 10);
  }, [availableSongs, lbScope, leaderboard, selectedSong.id]);

  const songTitleById = useMemo(() => {
    const map = new Map<GuitarSongId, string>();
    for (const s of GUITAR_SONGS) map.set(s.id, s.title);
    return map;
  }, []);

  const grade = getGradeForAccuracy(hud.accuracy);
  const progressPct = clamp(
    (hud.elapsedSec / Math.max(1, selectedSong.durationSec)) * 100,
    0,
    100
  );

  const isActiveStage = stage === "active";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Guitar Shredder"
      className={`fixed inset-0 z-[450] overflow-hidden select-none ${
        stage === "exiting" ? "pointer-events-none" : ""
      }`}
    >
      {/* Hidden audio element for song playback */}
      <audio ref={audioRef} preload="auto" />

      {/* Backdrop & concert stage lighting (fades cleanly so under-desk remains visible during flight) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 bg-zinc-950/92 backdrop-blur-[6px] transition-opacity duration-500 ${
          isActiveStage ? "opacity-100" : "opacity-0"
        }`}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 68% 54% at 50% 82%, rgba(168, 85, 247, 0.20) 0%, rgba(63, 63, 70, 0.14) 44%, rgba(9, 9, 11, 0.97) 100%)",
          }}
        />
      </div>

      {/* Top navigation & status bar */}
      <header
        className={`fixed top-0 inset-x-0 z-[465] flex items-center justify-between px-5 py-3.5 border-b-2 border-zinc-600/70 bg-zinc-950/90 transition-opacity ${
          isActiveStage
            ? "opacity-100 duration-300 delay-250"
            : "opacity-0 pointer-events-none duration-200"
        }`}
      >
        <div className="flex items-center gap-3">
          <img
            src="/media/osscreen/mtosLogo.svg"
            alt=""
            aria-hidden="true"
            className="inline-flex h-6 w-6 sm:h-7 sm:w-7 object-contain select-none pointer-events-none"
          />
          <h2 className="font-shredder text-xl sm:text-2xl text-purple-300 drop-shadow-[0_2px_12px_rgba(168,85,247,0.55)] leading-none">
            Guitar Shredder
          </h2>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="hidden sm:inline-flex items-center gap-1 border-2 border-zinc-500/70 bg-zinc-900/90 px-3 py-1 text-[11px] font-medium text-zinc-200">
            Hold
            {LANE_CONFIGS.map((lane) => (
              <kbd
                key={lane.key}
                className="ml-0.5 inline-flex h-4 w-4 items-center justify-center border border-black/70 text-[10px] font-bold text-black"
                style={{ backgroundColor: lane.color }}
              >
                {lane.key}
              </kbd>
            ))}
            <span className="mx-0.5 text-zinc-400">+</span>
            <kbd className="inline-flex h-4 items-center justify-center border border-purple-400/70 bg-purple-950/85 px-1.5 text-[10px] font-bold text-purple-200">
              Space
            </kbd>
            <span className="ml-0.5 text-zinc-300">to strum</span>
          </span>
          <button
            type="button"
            onClick={beginClose}
            className="border-2 border-zinc-400/75 bg-zinc-800/90 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-zinc-100 hover:border-purple-400 hover:bg-purple-950/80 hover:text-purple-200 transition-colors cursor-pointer"
          >
            Exit (Esc)
          </button>
        </div>
      </header>

      {/* Live 60fps Guitar Hero Highway Canvas (layered above guitar so notes glide onto the 1-5 fret keys) */}
      {(phase === "countdown" || phase === "playing") && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          style={{ width: "100vw", height: "100vh" }}
          className="fixed inset-0 w-full h-full z-[456] pointer-events-none"
        />
      )}

      {/* Horizontal Rock Band Guitar (rotated 180deg) flying between resting spot and play position */}
      <div
        style={{
          left: `${layout.guitarLeft.toFixed(1)}px`,
          top: `${layout.guitarTop.toFixed(1)}px`,
          width: `${layout.guitarW.toFixed(1)}px`,
          height: `${layout.guitarH.toFixed(1)}px`,
          transformOrigin: "50% 50%",
          transform: guitarTransform,
          transition: guitarTransition,
        }}
        className="fixed z-[454] pointer-events-none will-change-transform"
      >
        <img
          src="/media/desk/rockbandguitar.png"
          alt="Rock Band guitar"
          draggable={false}
          decoding="async"
          className="block w-full h-full object-contain rotate-180 pointer-events-none select-none drop-shadow-[0_18px_36px_rgba(0,0,0,0.85)]"
        />

        {/* The 5 top-of-neck fret buttons (fade in once guitar locks horizontal, fade out on exit) */}
        {LANE_CONFIGS.map((lane) => {
          const isPressed = pressedLanes[lane.index];
          return (
            <button
              key={lane.key}
              ref={(el) => {
                fretButtonRefs.current[lane.index] = el;
              }}
              type="button"
              aria-label={`Fret ${lane.key} (${lane.name})`}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setLanePressed(lane.index, true);
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                setLanePressed(lane.index, false);
              }}
              onPointerLeave={() => {
                if (pressedLanesRef.current[lane.index]) {
                  setLanePressed(lane.index, false);
                }
              }}
              onPointerCancel={() => setLanePressed(lane.index, false)}
              style={{
                left: `${lane.fretLeftPct}%`,
                width: `${lane.fretWidthPct}%`,
                top: `${GUITAR_GEOMETRY.NECK_TOP_PCT}%`,
                height: `${GUITAR_GEOMETRY.NECK_HEIGHT_PCT}%`,
                background: isPressed
                  ? `linear-gradient(180deg, ${lane.lightColor} 0%, ${lane.color} 100%)`
                  : `linear-gradient(180deg, ${lane.color}dd 0%, ${lane.color}aa 100%)`,
                boxShadow: isPressed
                  ? `0 0 22px 6px ${lane.glow}, inset 0 2px 4px rgba(255,255,255,0.85)`
                  : `0 0 10px 1px ${lane.glow}, inset 0 1px 2px rgba(255,255,255,0.55)`,
                transform: isPressed ? "translateY(2px) scale(0.96)" : "none",
              }}
              className={`absolute z-10 flex items-center justify-center border-2 border-black/75 cursor-pointer transition-[transform,opacity] touch-none focus:outline-none ${
                isActiveStage
                  ? "pointer-events-auto opacity-100 duration-300 delay-250"
                  : "pointer-events-none opacity-0 duration-200"
              }`}
            >
              <span className="text-sm sm:text-lg md:text-xl font-black text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)] leading-none">
                {lane.key}
              </span>
            </button>
          );
        })}
      </div>

      {/* Countdown center callout */}
      {phase === "countdown" && (
        <div
          aria-live="polite"
          className="fixed inset-x-0 top-[30%] z-[462] flex justify-center pointer-events-none"
        >
          <div className="font-shredder text-6xl sm:text-8xl tracking-wide text-purple-300 drop-shadow-[0_0_28px_rgba(168,85,247,0.85)]">
            {hud.countdownLabel}
          </div>
        </div>
      )}

      {/* Playing HUD panels (left & right of highway) */}
      {(phase === "countdown" || phase === "playing") && (
        <>
          <aside className="fixed left-4 sm:left-6 top-[78px] z-[462] w-[158px] sm:w-[192px] border-4 border-zinc-400/70 border-t-purple-400 bg-zinc-900/88 p-3.5 shadow-[5px_5px_0px_rgba(126,34,206,0.45)] backdrop-blur-md">
            <div className="pointer-events-none">
              <div className="text-[10px] uppercase tracking-[0.18em] text-zinc-400 font-bold">
                Score
              </div>
              <div className="font-shredder text-2xl sm:text-3xl tabular-nums text-white leading-tight">
                {hud.score.toLocaleString()}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 pt-2.5 border-t-2 border-zinc-700/80">
                <div>
                  <div className="text-[10px] uppercase tracking-[0.16em] text-zinc-400">
                    Streak
                  </div>
                  <div className="text-lg font-extrabold tabular-nums text-purple-300">
                    {hud.streak}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-[0.16em] text-zinc-400">
                    Mult
                  </div>
                  <div className="font-shredder text-xl tabular-nums text-purple-200 leading-tight">
                    {hud.multiplier}x
                  </div>
                </div>
              </div>
              <div className="mt-2 pt-2 border-t-2 border-zinc-700/80 flex items-baseline justify-between">
                <span className="text-[10px] uppercase tracking-[0.16em] text-zinc-400">
                  Accuracy
                </span>
                <span className="text-sm font-bold tabular-nums text-emerald-300">
                  {hud.accuracy.toFixed(1)}%
                </span>
              </div>
            </div>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsStrumming(true);
                triggerStrum();
              }}
              onPointerUp={() => setIsStrumming(false)}
              onPointerLeave={() => setIsStrumming(false)}
              onPointerCancel={() => setIsStrumming(false)}
              className={`mt-3 w-full border-2 py-1.5 text-[10px] font-black uppercase tracking-[0.16em] transition-all cursor-pointer touch-none ${
                isStrumming
                  ? "border-purple-200 bg-purple-500 text-white shadow-[0_0_18px_rgba(168,85,247,0.8)] scale-[0.97]"
                  : "border-purple-400/70 bg-purple-950/65 text-purple-200 hover:bg-purple-900/70"
              }`}
            >
              Space — Strum
            </button>
          </aside>

          <aside className="fixed right-4 sm:right-6 top-[78px] z-[462] w-[180px] sm:w-[228px] border-4 border-zinc-400/70 border-t-purple-400 bg-zinc-900/88 p-3.5 shadow-[5px_5px_0px_rgba(126,34,206,0.45)] backdrop-blur-md">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-shredder truncate text-sm sm:text-base text-white leading-tight">
                  {selectedSong.title}
                </div>
                <div className="text-[11px] text-zinc-400">
                  {selectedSong.artist}
                </div>
              </div>
              <span
                className={`shrink-0 border-2 px-1.5 py-0.5 text-[9px] font-black tracking-wider ${DIFFICULTY_STYLES[selectedSong.difficulty]}`}
              >
                {selectedSong.difficulty}
              </span>
            </div>
            <div className="mt-3">
              <div className="h-2 w-full overflow-hidden border border-zinc-600 bg-zinc-800">
                <div
                  className="h-full bg-purple-400 transition-all duration-150"
                  style={{
                    width: `${progressPct.toFixed(1)}%`,
                  }}
                />
              </div>
              <div className="mt-1 flex justify-between text-[10px] tabular-nums text-zinc-400">
                <span>{formatSongDuration(hud.elapsedSec)}</span>
                <span>{formatSongDuration(selectedSong.durationSec)}</span>
              </div>
            </div>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => startSong()}
                className="flex-1 border-2 border-zinc-500/80 bg-zinc-800 px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-100 hover:border-purple-400 hover:bg-purple-950/75 hover:text-purple-200 transition-colors cursor-pointer"
              >
                Restart
              </button>
              <button
                type="button"
                onClick={returnToMenu}
                className="flex-1 border-2 border-zinc-500/80 bg-zinc-950 px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-200 hover:border-purple-400 hover:bg-purple-950/75 hover:text-purple-200 transition-colors cursor-pointer"
              >
                Songs
              </button>
            </div>
          </aside>
        </>
      )}

      {/* Menu overlay: Song selector + persistent leaderboard */}
      {phase === "menu" && (
        <div
          className={`fixed inset-x-0 top-[62px] z-[460] flex justify-center px-4 overflow-y-auto transition-opacity ${
            isActiveStage
              ? "opacity-100 duration-300 delay-250"
              : "opacity-0 pointer-events-none duration-200"
          }`}
          style={{
            bottom: `${Math.max(115, layout.neckH + 46)}px`,
          }}
        >
          <div className="my-auto flex w-full max-w-[920px] flex-col gap-3 border-4 border-zinc-400/75 border-t-purple-400 bg-zinc-900/92 p-3.5 sm:p-4 shadow-[8px_8px_0px_rgba(126,34,206,0.45)] backdrop-blur-lg">
            {/* Top: Horizontal draggable & scrollable vinyl record carousel */}
            <GuitarRecordCarousel
              songs={availableSongs}
              selectedSongId={selectedSong.id}
              onSelectSong={setSelectedSongId}
              onDoubleClickSelected={(song) => startSong(song)}
            />

            {/* Bottom row: Selected song details + compact persistent leaderboard */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch">
              <section className="md:col-span-7 flex flex-col justify-between border-2 border-zinc-600/80 bg-zinc-950/85 p-3.5 sm:p-4">
                <div>
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <h3 className="font-shredder truncate text-xl sm:text-2xl text-white leading-tight">
                        {selectedSong.title}
                      </h3>
                      <div className="mt-0.5 text-xs text-zinc-400">
                        {selectedSong.artist}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 border-2 px-2 py-0.5 text-[10px] font-black tracking-wider ${DIFFICULTY_STYLES[selectedSong.difficulty]}`}
                    >
                      {selectedSong.difficulty}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-zinc-300 leading-relaxed">
                    {selectedSong.description}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2 text-[10px] font-bold uppercase tracking-wider text-zinc-200">
                    <span className="border-2 border-zinc-600/75 bg-zinc-900 px-2 py-1">
                      {formatSongDuration(selectedSong.durationSec)}
                    </span>
                    <span className="border-2 border-zinc-600/75 bg-zinc-900 px-2 py-1">
                      {selectedSong.bpm} BPM
                    </span>
                    <span className="border-2 border-zinc-600/75 bg-zinc-900 px-2 py-1">
                      {selectedSong.notes.length} notes
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => startSong(selectedSong)}
                  className="font-shredder mt-3.5 w-full border-2 border-purple-200 bg-gradient-to-r from-purple-600 via-purple-500 to-fuchsia-600 py-2.5 text-lg sm:text-xl tracking-[0.08em] text-white shadow-[4px_4px_0px_rgba(24,24,27,0.95)] hover:brightness-110 active:translate-x-[1px] active:translate-y-[1px] transition-all cursor-pointer"
                >
                  Start Shredding
                </button>
              </section>

              {/* Right column: Persistent leaderboard */}
              <section className="md:col-span-5 flex flex-col border-2 border-zinc-600/80 bg-zinc-950/85 p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="font-shredder text-base text-purple-200 leading-none">
                    Leaderboard
                  </h3>
                  <div className="inline-flex border-2 border-zinc-500/75 bg-zinc-900 p-0.5 text-[10px] font-bold">
                    <button
                      type="button"
                      onClick={() => setLbScope("song")}
                      className={`px-2 py-0.5 uppercase tracking-wider transition-colors cursor-pointer ${
                        lbScope === "song"
                          ? "bg-purple-600 text-white"
                          : "text-zinc-400 hover:text-zinc-100"
                      }`}
                    >
                      This Song
                    </button>
                    <button
                      type="button"
                      onClick={() => setLbScope("all")}
                      className={`px-2 py-0.5 uppercase tracking-wider transition-colors cursor-pointer ${
                        lbScope === "all"
                          ? "bg-purple-600 text-white"
                          : "text-zinc-400 hover:text-zinc-100"
                      }`}
                    >
                      All
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto max-h-[126px] space-y-1.5 pr-1">
                  {lbLoading ? (
                    <div className="py-6 text-center text-xs text-zinc-400">
                      Loading scores...
                    </div>
                  ) : visibleLeaderboard.length === 0 ? (
                    <div className="py-6 text-center text-xs text-zinc-400">
                      No scores yet. Be the first to shred!
                    </div>
                  ) : (
                    visibleLeaderboard.map((entry, idx) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between gap-2 border-2 border-zinc-700/75 bg-zinc-900/85 px-2.5 py-1 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-5 text-center font-black tabular-nums ${
                              idx === 0
                                ? "text-purple-300"
                                : idx === 1
                                ? "text-zinc-200"
                                : idx === 2
                                ? "text-zinc-400"
                                : "text-zinc-500"
                            }`}
                          >
                            #{idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-zinc-100">
                              {entry.name}
                            </div>
                            <div className="truncate text-[10px] text-zinc-400">
                              {lbScope === "all"
                                ? `${songTitleById.get(entry.songId) ?? entry.songId} • `
                                : ""}
                              {entry.accuracy.toFixed(1)}% • {entry.maxStreak}x
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-black tabular-nums text-purple-200">
                            {entry.score.toLocaleString()}
                          </span>
                          <span
                            className={`border-2 px-1.5 py-0.5 text-[10px] font-black ${GRADE_STYLES[entry.grade]}`}
                          >
                            {entry.grade}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="mt-2 pt-1.5 border-t-2 border-zinc-700/75 flex items-center justify-between text-[10px] text-zinc-400">
                  <span>
                    {lbStorage === "server"
                      ? "Saved globally"
                      : "Saved locally on this browser"}
                  </span>
                  <span>Hold 1–5 &amp; press Space</span>
                </div>
              </section>
            </div>
          </div>
        </div>
      )}

      {/* Results & save-to-leaderboard overlay */}
      {phase === "results" && (
        <div
          className={`fixed inset-x-0 top-[62px] z-[460] flex justify-center px-4 overflow-y-auto transition-opacity ${
            isActiveStage
              ? "opacity-100 duration-300 delay-250"
              : "opacity-0 pointer-events-none duration-200"
          }`}
          style={{
            bottom: `${Math.max(115, layout.neckH + 46)}px`,
          }}
        >
          <div className="my-auto w-full max-w-[780px] border-4 border-zinc-400/75 border-t-purple-400 bg-zinc-900/94 p-5 shadow-[8px_8px_0px_rgba(126,34,206,0.45)] backdrop-blur-lg">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-zinc-700/80 pb-4">
              <div>
                <div className="font-shredder text-xs sm:text-sm text-purple-300">
                  Song Complete
                </div>
                <h3 className="font-shredder text-xl sm:text-2xl text-white">
                  {selectedSong.title}
                </h3>
                <p className="text-xs text-zinc-400">
                  {selectedSong.artist} • {selectedSong.difficulty}
                </p>
              </div>
              <div
                className={`font-shredder flex h-16 w-16 items-center justify-center border-4 text-4xl ${GRADE_STYLES[grade]}`}
              >
                {grade}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
              <div className="border-2 border-zinc-600/80 bg-zinc-950/85 p-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Score
                </div>
                <div className="font-shredder text-xl sm:text-2xl tabular-nums text-white">
                  {hud.score.toLocaleString()}
                </div>
              </div>
              <div className="border-2 border-zinc-600/80 bg-zinc-950/85 p-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Accuracy
                </div>
                <div className="text-xl font-black tabular-nums text-emerald-300">
                  {hud.accuracy.toFixed(1)}%
                </div>
              </div>
              <div className="border-2 border-zinc-600/80 bg-zinc-950/85 p-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Max Streak
                </div>
                <div className="text-xl font-black tabular-nums text-purple-300">
                  {hud.maxStreak}
                </div>
              </div>
              <div className="border-2 border-zinc-600/80 bg-zinc-950/85 p-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Hits / Miss
                </div>
                <div className="text-sm font-bold tabular-nums text-zinc-200 pt-1">
                  <span className="text-purple-200">{hud.perfect}</span>
                  {" / "}
                  <span className="text-sky-300">{hud.good}</span>
                  {" / "}
                  <span className="text-rose-300">{hud.miss}</span>
                </div>
              </div>
            </div>

            {/* Save score form */}
            <form
              onSubmit={handleSaveScore}
              className="mt-4 flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                maxLength={24}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                disabled={saveState === "saving" || saveState === "saved"}
                placeholder="Enter your name for the leaderboard"
                className="flex-1 border-2 border-zinc-500 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-purple-400 focus:outline-none disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={saveState === "saving" || saveState === "saved"}
                className="border-2 border-purple-200 bg-purple-600 px-5 py-2.5 text-xs font-black uppercase tracking-[0.16em] text-white hover:bg-purple-500 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {saveState === "saving"
                  ? "Saving..."
                  : saveState === "saved"
                  ? "Saved!"
                  : "Save Score"}
              </button>
            </form>
            {saveError && (
              <p className="mt-1.5 text-xs text-rose-300">{saveError}</p>
            )}

            {/* Updated top scores for this song */}
            <div className="mt-4 max-h-[150px] overflow-y-auto space-y-1.5 pr-1">
              {sortLeaderboard(
                leaderboard.filter((entry) => entry.songId === selectedSong.id)
              )
                .slice(0, 5)
                .map((entry, idx) => (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between border-2 px-3 py-1.5 text-xs ${
                      entry.id === savedEntryId
                        ? "border-purple-400 bg-purple-500/20"
                        : "border-zinc-700/75 bg-zinc-950/75"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-5 font-black text-zinc-400 tabular-nums">
                        #{idx + 1}
                      </span>
                      <span className="truncate font-semibold text-zinc-100">
                        {entry.name}
                      </span>
                      <span className="text-[10px] text-zinc-400">
                        {entry.accuracy.toFixed(1)}%
                      </span>
                    </div>
                    <span className="font-black tabular-nums text-purple-200">
                      {entry.score.toLocaleString()}
                    </span>
                  </div>
                ))}
            </div>

            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => startSong()}
                className="flex-1 border-2 border-purple-200 bg-purple-600 py-2.5 text-xs font-black uppercase tracking-[0.14em] text-white hover:bg-purple-500 transition-colors cursor-pointer"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={returnToMenu}
                className="flex-1 border-2 border-zinc-400/75 bg-zinc-800 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-zinc-100 hover:border-purple-400 hover:bg-purple-950/80 hover:text-purple-200 transition-colors cursor-pointer"
              >
                Song Select
              </button>
              <button
                type="button"
                onClick={beginClose}
                className="border-2 border-zinc-600 bg-zinc-950 px-4 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-zinc-300 hover:border-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                Back Under Desk
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function GuitarHeroGame({
  initialPose,
  getRestingPose,
  onClose,
}: {
  initialPose: GuitarRestingPose | null;
  getRestingPose: () => GuitarRestingPose | null;
  onClose: () => void;
}) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!isClient) return null;

  return createPortal(
    <GuitarHeroOverlay
      initialPose={initialPose}
      getRestingPose={getRestingPose}
      onClose={onClose}
    />,
    document.body
  );
}
