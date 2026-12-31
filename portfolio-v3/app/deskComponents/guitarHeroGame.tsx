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
  DIFFICULTY_RANK,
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

interface FlameBurst {
  lane: number;
  color: string;
  lightColor: string;
  bornAt: number;
  kind: "PERFECT" | "GOOD";
  seed: number;
}

interface ActiveSustain {
  noteIdx: number;
  lane: number;
  startTime: number;
  endTime: number;
  lastTickTime: number;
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
const SUSTAIN_RELEASE_GRACE = 0.14;
const SUSTAIN_TICK_SEC = 0.15;
const PREVIEW_MAX_SEC = 28;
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

function drawFlameTongue(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  halfW: number,
  height: number,
  sway: number
): void {
  ctx.beginPath();
  ctx.moveTo(cx - halfW, baseY);
  ctx.bezierCurveTo(
    cx - halfW * 1.18,
    baseY - height * 0.36,
    cx - halfW * 0.42 + sway * 0.45,
    baseY - height * 0.72,
    cx + sway,
    baseY - height
  );
  ctx.bezierCurveTo(
    cx + halfW * 0.42 + sway * 0.45,
    baseY - height * 0.72,
    cx + halfW * 1.18,
    baseY - height * 0.36,
    cx + halfW,
    baseY
  );
  ctx.closePath();
  ctx.fill();
}

function drawGuitarHeroFlame(
  ctx: CanvasRenderingContext2D,
  bx: number,
  strikeY: number,
  laneW: number,
  color: string,
  lightColor: string,
  age01: number,
  isPerfect: boolean,
  seed: number,
  timeSec: number,
  continuous: boolean
): void {
  const fade = continuous ? 1 : clamp(1 - age01, 0, 1);
  if (fade <= 0.01) return;

  const flicker1 = Math.sin(timeSec * 38 + seed * 11.3);
  const flicker2 = Math.cos(timeSec * 53 + seed * 7.7);
  const pulse = continuous
    ? 0.92 + 0.14 * flicker1
    : 0.72 + (1 - Math.abs(age01 - 0.25) / 0.75) * 0.55;
  const heightScale = (isPerfect ? 1.2 : 0.95) * pulse;
  const baseH = laneW * (continuous ? 1.48 : 1.72) * heightScale;
  const baseHalfW = laneW * (continuous ? 0.46 : 0.52) * (continuous ? 1 : 1 - age01 * 0.32);

  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  // 1. Purple-line impact flash halo
  const haloR = laneW * (continuous ? 0.78 : 0.72 + age01 * 0.65);
  const halo = ctx.createRadialGradient(bx, strikeY, 0, bx, strikeY, haloR);
  halo.addColorStop(0, "rgba(255, 255, 255, 0.95)");
  halo.addColorStop(0.28, lightColor);
  halo.addColorStop(0.62, color);
  halo.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.globalAlpha = fade * (continuous ? 0.72 : 0.88);
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.ellipse(bx, strikeY, haloR, haloR * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Outer roaring Guitar Hero flame (amber/orange + lane tint)
  const outerGrad = ctx.createLinearGradient(bx, strikeY, bx, strikeY - baseH);
  outerGrad.addColorStop(0, color);
  outerGrad.addColorStop(0.42, "#f97316");
  outerGrad.addColorStop(0.78, "#facc15");
  outerGrad.addColorStop(1, "rgba(250, 204, 21, 0)");
  ctx.globalAlpha = fade * (continuous ? 0.82 : 0.9);
  ctx.fillStyle = outerGrad;
  drawFlameTongue(ctx, bx, strikeY + 2, baseHalfW * 1.05, baseH, flicker1 * laneW * 0.14);

  // Side flame licks for classic Guitar Hero blaze silhouette
  ctx.globalAlpha = fade * 0.62;
  drawFlameTongue(
    ctx,
    bx - baseHalfW * 0.42,
    strikeY + 2,
    baseHalfW * 0.52,
    baseH * (0.68 + 0.1 * flicker2),
    -laneW * 0.16 + flicker2 * 4
  );
  drawFlameTongue(
    ctx,
    bx + baseHalfW * 0.42,
    strikeY + 2,
    baseHalfW * 0.52,
    baseH * (0.68 - 0.1 * flicker1),
    laneW * 0.16 - flicker1 * 4
  );

  // 3. Mid golden flame
  const midH = baseH * 0.72;
  const midGrad = ctx.createLinearGradient(bx, strikeY, bx, strikeY - midH);
  midGrad.addColorStop(0, "#ffffff");
  midGrad.addColorStop(0.35, "#fde047");
  midGrad.addColorStop(0.8, "#fb923c");
  midGrad.addColorStop(1, "rgba(251, 146, 60, 0)");
  ctx.globalAlpha = fade * 0.92;
  ctx.fillStyle = midGrad;
  drawFlameTongue(ctx, bx, strikeY + 1, baseHalfW * 0.64, midH, flicker2 * laneW * 0.09);

  // 4. White-hot inner flame core
  const coreH = baseH * 0.42;
  ctx.globalAlpha = fade * 0.96;
  ctx.fillStyle = "#ffffff";
  drawFlameTongue(ctx, bx, strikeY + 1, baseHalfW * 0.34, coreH, -flicker1 * 2.5);

  // 5. Initial impact ring on strike bar (bursts only)
  if (!continuous && age01 < 0.65) {
    const ringT = age01 / 0.65;
    const ringR = laneW * (0.45 + ringT * (isPerfect ? 1.1 : 0.8));
    ctx.globalAlpha = (1 - ringT) * 0.85;
    ctx.strokeStyle = isPerfect ? "#fef08a" : lightColor;
    ctx.lineWidth = (isPerfect ? 3.5 : 2.5) * (1 - ringT * 0.5);
    ctx.beginPath();
    ctx.ellipse(bx, strikeY, ringR, ringR * 0.36, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 6. Rising incandescent sparks / embers
  const sparkCount = continuous ? 6 : 8;
  for (let s = 0; s < sparkCount; s++) {
    const phase = continuous
      ? (timeSec * (2.2 + (s % 3) * 0.55) + seed * 3.1 + s * 0.37) % 1
      : age01;
    const angle = ((s / sparkCount) - 0.5) * 1.4 + Math.sin(seed * 9 + s * 4.1) * 0.35;
    const spread = laneW * (0.55 + (s % 3) * 0.28);
    const sx = bx + Math.sin(angle) * spread * phase + Math.sin(phase * 9 + s) * 3;
    const sy = strikeY - phase * baseH * (1.05 + (s % 3) * 0.24);
    const sr = (1 - phase) * (s % 2 === 0 ? 3.2 : 2.1);
    if (sr <= 0.3) continue;
    ctx.globalAlpha = (1 - phase) * fade * 0.95;
    ctx.fillStyle = s % 3 === 0 ? "#ffffff" : s % 3 === 1 ? "#fef08a" : lightColor;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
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
    useState<GuitarSongId>("cocktail-jazz");
  const [isPreviewMuted, setIsPreviewMuted] = useState(false);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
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
  const previewDebounceRef = useRef<number | null>(null);
  const previewFadeRef = useRef<number | null>(null);
  const blobUrlCacheRef = useRef<Map<string, string>>(new Map());
  const missAudioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const strumFlashAtRef = useRef(0);

  const phaseRef = useRef<GamePhase>("menu");
  const selectedSongRef = useRef<GuitarSongChart>(GUITAR_SONGS[0]);
  const pressedLanesRef = useRef<boolean[]>([
    false,
    false,
    false,
    false,
    false,
  ]);
  // 0=pending, 1=hit/done, 2=missed, 3=holding sustain, 4=sustain released early
  const noteStatesRef = useRef<Uint8Array>(new Uint8Array(0));
  const activeSustainsRef = useRef<ActiveSustain[]>([]);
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
  const burstsRef = useRef<FlameBurst[]>([]);
  const burstSeedRef = useRef(1);
  const judgementRef = useRef<JudgementEffect | null>(null);
  const flashLanesRef = useRef<number[]>([0, 0, 0, 0, 0]);
  const isClosingRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);
  const getRestingPoseRef = useRef(getRestingPose);
  const onCloseRef = useRef(onClose);

  const isHiddenMusicUnlocked = useHiddenMusicUnlocked();
  const availableSongs = useMemo(() => {
    const filtered = isHiddenMusicUnlocked
      ? [...GUITAR_SONGS]
      : GUITAR_SONGS.filter((s) => !s.hidden);
    return filtered.sort(
      (a, b) => DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty]
    );
  }, [isHiddenMusicUnlocked]);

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

  const stopPreviewAudio = useCallback(() => {
    if (previewDebounceRef.current !== null) {
      window.clearTimeout(previewDebounceRef.current);
      previewDebounceRef.current = null;
    }
    if (previewFadeRef.current !== null) {
      window.clearInterval(previewFadeRef.current);
      previewFadeRef.current = null;
    }
    const audio = audioRef.current;
    if (audio && phaseRef.current === "menu") {
      audio.pause();
      audio.volume = 0;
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
      } else if (states[i] === 3) {
        states[i] = 1;
      }
    }
    activeSustainsRef.current = [];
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
          seed: burstSeedRef.current++,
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
          seed: burstSeedRef.current++,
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
          const hitNote = song.notes[noteIdx];
          const hasSustain =
            typeof hitNote.duration === "number" && hitNote.duration >= 0.25;

          if (hasSustain && hitNote.duration) {
            states[noteIdx] = 3;
            activeSustainsRef.current.push({
              noteIdx,
              lane,
              startTime: hitNote.time,
              endTime: hitNote.time + hitNote.duration,
              lastTickTime: Math.max(songTime, hitNote.time),
            });
          } else {
            states[noteIdx] = 1;
          }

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
            seed: burstSeedRef.current++,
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
      stopPreviewAudio();
      stopSongAudio();

      const audio = audioRef.current;
      if (audio) {
        const cachedBlobUrl = blobUrlCacheRef.current.get(target.src);
        const nextSrc =
          cachedBlobUrl ??
          `${target.src}${target.src.includes("?") ? "&" : "?"}gh=1`;
        const absoluteSrc = cachedBlobUrl
          ? cachedBlobUrl
          : new URL(nextSrc, window.location.href).href;
        if (audio.src !== absoluteSrc) {
          audio.src = nextSrc;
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
      activeSustainsRef.current = [];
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
    [pushHudSnapshot, stopPreviewAudio, stopSongAudio]
  );

  const returnToMenu = useCallback(() => {
    stopSongAudio();
    activeSustainsRef.current = [];
    phaseRef.current = "menu";
    setPhase("menu");
    burstsRef.current = [];
    judgementRef.current = null;
  }, [stopSongAudio]);

  const beginClose = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    stopPreviewAudio();
    stopSongAudio();
    activeSustainsRef.current = [];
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
  }, [stopPreviewAudio, stopSongAudio]);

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
    const blobCache = blobUrlCacheRef.current;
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
      stopPreviewAudio();
      stopSongAudio();
      blobCache.forEach((blobUrl) => {
        URL.revokeObjectURL(blobUrl);
      });
      blobCache.clear();
      if (missAudioCtxRef.current) {
        void missAudioCtxRef.current.close().catch(() => {});
        missAudioCtxRef.current = null;
      }
      window.dispatchEvent(
        new CustomEvent("mtos:shred-mode", { detail: { active: false } })
      );
    };
  }, [stopPreviewAudio, stopSongAudio]);

  // Menu song preview: plays the currently selected song starting partway through
  useEffect(() => {
    if (
      phase !== "menu" ||
      stage !== "active" ||
      isPreviewMuted ||
      isClosingRef.current
    ) {
      stopPreviewAudio();
      return;
    }

    const preview = audioRef.current;
    if (!preview) return;

    let cancelled = false;
    let gestureRetryAttached = false;
    let startedPlayback = false;
    const abortController = new AbortController();
    const previewStart = Math.max(0, selectedSong.previewStartSec);
    const previewEnd = Math.min(
      Math.max(previewStart + 8, selectedSong.durationSec - 1),
      previewStart + PREVIEW_MAX_SEC
    );

    const startFadeIn = () => {
      if (previewFadeRef.current !== null) {
        window.clearInterval(previewFadeRef.current);
      }
      let vol = 0.04;
      preview.volume = vol;
      previewFadeRef.current = window.setInterval(() => {
        if (cancelled || preview.paused || phaseRef.current !== "menu") {
          if (previewFadeRef.current !== null) {
            window.clearInterval(previewFadeRef.current);
            previewFadeRef.current = null;
          }
          return;
        }
        vol = Math.min(0.48, vol + 0.045);
        preview.volume = vol;
        if (vol >= 0.48 && previewFadeRef.current !== null) {
          window.clearInterval(previewFadeRef.current);
          previewFadeRef.current = null;
        }
      }, 45);
    };

    const seekToPreviewStart = () => {
      const targetStart =
        Number.isFinite(preview.duration) && preview.duration > 10
          ? clamp(previewStart, 0, Math.max(0, preview.duration - 8))
          : previewStart;
      try {
        preview.currentTime = targetStart;
      } catch {
        // Ignore if not seekable yet
      }
    };

    const handleTimeUpdate = () => {
      if (cancelled || preview.paused || phaseRef.current !== "menu") return;
      if (preview.currentTime >= previewEnd) {
        seekToPreviewStart();
      }
    };

    const removeGestureRetry = () => {
      if (!gestureRetryAttached) return;
      gestureRetryAttached = false;
      window.removeEventListener("pointerdown", retryPlay, true);
      window.removeEventListener("keydown", retryPlay, true);
    };

    const playPreview = () => {
      if (
        cancelled ||
        startedPlayback ||
        phaseRef.current !== "menu" ||
        isClosingRef.current
      ) {
        return;
      }
      startedPlayback = true;
      seekToPreviewStart();
      preview.volume = 0.04;
      void preview
        .play()
        .then(() => {
          if (cancelled || phaseRef.current !== "menu") {
            preview.pause();
            return;
          }
          removeGestureRetry();
          startFadeIn();
        })
        .catch(() => {
          startedPlayback = false;
          if (!cancelled && !gestureRetryAttached) {
            gestureRetryAttached = true;
            window.addEventListener("pointerdown", retryPlay, {
              capture: true,
              once: true,
            });
            window.addEventListener("keydown", retryPlay, {
              capture: true,
              once: true,
            });
          }
        });
    };

    const retryPlay = () => {
      gestureRetryAttached = false;
      playPreview();
    };

    const handleLoadedMetadata = () => {
      if (!cancelled) {
        playPreview();
      }
    };

    preview.addEventListener("timeupdate", handleTimeUpdate);

    // Load into an in-memory Blob URL (cached per song) so seeking to previewStartSec
    // is instant & exact even when dev servers serve 200 OK without byte-range support
    previewDebounceRef.current = window.setTimeout(() => {
      previewDebounceRef.current = null;
      if (cancelled || phaseRef.current !== "menu") return;

      const loadAndPlayUrl = (playableUrl: string) => {
        if (cancelled || phaseRef.current !== "menu") return;
        if (preview.src !== playableUrl) {
          preview.pause();
          preview.addEventListener("loadedmetadata", handleLoadedMetadata, {
            once: true,
          });
          preview.src = playableUrl;
          preview.load();
        } else if (preview.readyState >= 1) {
          playPreview();
        } else {
          preview.addEventListener("loadedmetadata", handleLoadedMetadata, {
            once: true,
          });
        }
      };

      const cached = blobUrlCacheRef.current.get(selectedSong.src);
      if (cached) {
        loadAndPlayUrl(cached);
        return;
      }

      void fetch(selectedSong.src, { signal: abortController.signal })
        .then((res) => {
          if (!res.ok) throw new Error("Audio fetch failed");
          return res.blob();
        })
        .then((blob) => {
          if (cancelled) return;
          const existing = blobUrlCacheRef.current.get(selectedSong.src);
          const blobUrl = existing ?? URL.createObjectURL(blob);
          if (!existing) {
            blobUrlCacheRef.current.set(selectedSong.src, blobUrl);
          }
          loadAndPlayUrl(blobUrl);
        })
        .catch(() => {
          if (cancelled || abortController.signal.aborted) return;
          const fallbackSrc = `${selectedSong.src}${selectedSong.src.includes("?") ? "&" : "?"}gh=1`;
          loadAndPlayUrl(new URL(fallbackSrc, window.location.href).href);
        });
    }, 180);

    return () => {
      cancelled = true;
      abortController.abort();
      removeGestureRetry();
      preview.removeEventListener("timeupdate", handleTimeUpdate);
      preview.removeEventListener("loadedmetadata", handleLoadedMetadata);
      stopPreviewAudio();
    };
  }, [
    phase,
    stage,
    selectedSong.id,
    selectedSong.src,
    selectedSong.previewStartSec,
    selectedSong.durationSec,
    isPreviewMuted,
    stopPreviewAudio,
  ]);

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

        // Update active held long/sustain notes
        const states = noteStatesRef.current;
        if (activeSustainsRef.current.length > 0) {
          const nextSustains: ActiveSustain[] = [];
          const stNow = songTimeRef.current;
          for (const s of activeSustainsRef.current) {
            const held = pressedLanesRef.current[s.lane];
            if (stNow >= s.endTime - 0.05) {
              states[s.noteIdx] = 1;
              scoreRef.current += 25 * getMultiplier(streakRef.current);
              const cfg = LANE_CONFIGS[s.lane];
              burstsRef.current.push({
                lane: s.lane,
                color: cfg.color,
                lightColor: cfg.lightColor,
                bornAt: now,
                kind: "PERFECT",
                seed: burstSeedRef.current++,
              });
              flashLanesRef.current[s.lane] = now;
            } else if (!held) {
              if (stNow >= s.endTime - SUSTAIN_RELEASE_GRACE) {
                states[s.noteIdx] = 1;
              } else {
                states[s.noteIdx] = 4;
              }
            } else {
              while (stNow - s.lastTickTime >= SUSTAIN_TICK_SEC) {
                s.lastTickTime += SUSTAIN_TICK_SEC;
                scoreRef.current += 35 * getMultiplier(streakRef.current);
              }
              flashLanesRef.current[s.lane] = now;
              nextSustains.push(s);
            }
          }
          activeSustainsRef.current = nextSustains;
        }

        // Auto-miss notes that passed the hit line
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
      let strikeY: number;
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
        strikeY = rects[0].top - canvasRect.top;
        cx = (divXs[0] + divXs[5]) / 2;
      } else {
        divXs = lay.dividerBottomXs;
        laneCenterXs = lay.laneBottomXs;
        laneWidths = lay.laneWidths;
        strikeY = lay.neckTopY;
        cx = lay.targetCenterX;
      }

      // Depth 0 = top of highway, Depth 1 = exact purple strike line (top edge of neck)
      const hSpan = Math.max(100, strikeY - topY);
      const leftEdgeBotX = divXs[0];
      const rightEdgeBotX = divXs[5];

      const taperAt = (depth: number) => {
        const t = clamp(depth, 0, 1);
        return HIGHWAY_TOP_SCALE + (1 - HIGHWAY_TOP_SCALE) * t;
      };
      const xAt = (botX: number, depth: number) =>
        cx + (botX - cx) * taperAt(depth);
      const yAt = (depth: number) => topY + depth * hSpan;
      const depthForTime = (t: number, songTime: number) => {
        const prog = 1 - (t - songTime) / APPROACH_TIME;
        return Math.pow(clamp(prog, 0, 1.15), 1.48);
      };

      // Highway deck backdrop (stops seamlessly at purple strike line on top edge of guitar neck)
      const deckGrad = ctx.createLinearGradient(0, topY, 0, strikeY);
      deckGrad.addColorStop(0, "rgba(6, 10, 24, 0.22)");
      deckGrad.addColorStop(0.2, "rgba(7, 11, 24, 0.80)");
      deckGrad.addColorStop(1, "rgba(10, 14, 28, 0.92)");

      ctx.beginPath();
      ctx.moveTo(xAt(leftEdgeBotX, 0) - 8, topY);
      ctx.lineTo(xAt(rightEdgeBotX, 0) + 8, topY);
      ctx.lineTo(xAt(rightEdgeBotX, 1) + 10, strikeY);
      ctx.lineTo(xAt(leftEdgeBotX, 1) - 10, strikeY);
      ctx.closePath();
      ctx.fillStyle = deckGrad;
      ctx.fill();

      // Side glowing highway rails aligned to exact left/right fret edges
      ctx.lineWidth = 3;
      const railGrad = ctx.createLinearGradient(0, topY, 0, strikeY);
      railGrad.addColorStop(0, "rgba(161, 161, 170, 0.12)");
      railGrad.addColorStop(0.35, "rgba(192, 132, 252, 0.55)");
      railGrad.addColorStop(1, "rgba(228, 228, 231, 0.9)");
      ctx.strokeStyle = railGrad;

      ctx.beginPath();
      ctx.moveTo(xAt(leftEdgeBotX, 0) - 6, topY);
      ctx.lineTo(xAt(leftEdgeBotX, 1) - 8, strikeY);
      ctx.moveTo(xAt(rightEdgeBotX, 0) + 6, topY);
      ctx.lineTo(xAt(rightEdgeBotX, 1) + 8, strikeY);
      ctx.stroke();

      // Exact 6 lane divider rays aligned to the 5 actual fret dividers on the neck
      ctx.lineWidth = 1.25;
      for (let i = 0; i <= 5; i++) {
        const bx = divXs[i];
        ctx.beginPath();
        ctx.moveTo(xAt(bx, 0), topY);
        ctx.lineTo(xAt(bx, 1), strikeY);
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

          const stripGrad = ctx.createLinearGradient(0, tlY, 0, strikeY);
          stripGrad.addColorStop(0, "rgba(0,0,0,0)");
          stripGrad.addColorStop(1, cfg.glow);

          ctx.save();
          ctx.globalAlpha = (isDown ? 0.3 : 0) + flashAlpha;
          ctx.fillStyle = stripGrad;
          ctx.beginPath();
          ctx.moveTo(xAt(lBot, startD), tlY);
          ctx.lineTo(xAt(rBot, startD), tlY);
          ctx.lineTo(xAt(rBot, 1), strikeY);
          ctx.lineTo(xAt(lBot, 1), strikeY);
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
        if (d > 1) continue;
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

      // Purple strike line at exact top edge of the guitar neck (notes hit when bottom edge touches it)
      const strumAge = now - strumFlashAtRef.current;
      const strumGlow = strumAge < 150 ? 1 - strumAge / 150 : 0;
      ctx.save();
      ctx.shadowColor = "rgba(168, 85, 247, 0.9)";
      ctx.shadowBlur = 8 + strumGlow * 14;
      ctx.strokeStyle =
        strumGlow > 0
          ? `rgba(233, 213, 255, ${(0.88 + strumGlow * 0.12).toFixed(3)})`
          : "rgba(192, 132, 252, 0.88)";
      ctx.lineWidth = 3.5 + strumGlow * 3.5;
      ctx.beginPath();
      ctx.moveTo(xAt(leftEdgeBotX, 1) - 10, strikeY);
      ctx.lineTo(xAt(rightEdgeBotX, 1) + 10, strikeY);
      ctx.stroke();
      ctx.restore();

      const songTime = songTimeRef.current;
      const states = noteStatesRef.current;
      const timeSec = now / 1000;

      // 1) Draw sustain / long-note glowing tails behind note heads
      for (let i = 0; i < song.notes.length; i++) {
        const note = song.notes[i];
        if (!note.duration || note.duration < 0.25) continue;
        const st = states[i];
        if (st === 1) continue; // completed sustain

        const endTime = note.time + note.duration;
        if (note.time - songTime > APPROACH_TIME) break;
        if (endTime < songTime - 0.08) continue;

        const isHeld = st === 3;
        const isDead = st === 2 || st === 4;
        const headTime = isHeld
          ? songTime
          : isDead
          ? Math.max(note.time, songTime)
          : note.time;
        const visibleEnd = Math.min(endTime, songTime + APPROACH_TIME);
        if (visibleEnd <= headTime + 0.01) continue;

        const cfg = LANE_CONFIGS[note.lane];
        const segs = 10;
        const pts: Array<{ x: number; y: number; w: number }> = [];
        for (let s = 0; s <= segs; s++) {
          const frac = s / segs;
          const tSample = headTime + (visibleEnd - headTime) * frac;
          const d = depthForTime(tSample, songTime);
          const rxSample =
            laneWidths[note.lane] * (0.22 + clamp(d, 0, 1.05) * 0.21);
          const rySample = rxSample * 0.44;
          const ySample = isHeld && s === 0 ? strikeY : yAt(d) - rySample * 0.55;
          const xBase = xAt(laneCenterXs[note.lane], d);
          const wobble =
            isHeld && s > 0 && s < segs
              ? Math.sin(timeSec * 42 + frac * 9) * 2.2
              : 0;
          const halfRibbon =
            laneWidths[note.lane] *
            (0.085 + clamp(d, 0, 1) * 0.095) *
            (isHeld ? 1.2 : 1);
          pts.push({ x: xBase + wobble, y: ySample, w: halfRibbon });
        }

        if (pts.length < 2) continue;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pts[0].x - pts[0].w, pts[0].y);
        for (let s = 1; s < pts.length; s++) {
          ctx.lineTo(pts[s].x - pts[s].w, pts[s].y);
        }
        for (let s = pts.length - 1; s >= 0; s--) {
          ctx.lineTo(pts[s].x + pts[s].w, pts[s].y);
        }
        ctx.closePath();

        if (isDead) {
          ctx.fillStyle = "rgba(113, 113, 122, 0.32)";
          ctx.fill();
        } else {
          ctx.shadowColor = isHeld ? cfg.lightColor : cfg.glow;
          ctx.shadowBlur = isHeld ? 18 : 10;
          ctx.fillStyle = isHeld ? cfg.lightColor : cfg.color;
          ctx.globalAlpha = isHeld ? 0.92 : 0.78;
          ctx.fill();

          // Bright center spine inside sustain beam
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let s = 1; s < pts.length; s++) {
            ctx.lineTo(pts[s].x, pts[s].y);
          }
          ctx.strokeStyle = isHeld ? "#ffffff" : cfg.lightColor;
          ctx.lineWidth = Math.max(2, pts[0].w * (isHeld ? 0.95 : 0.65));
          ctx.lineCap = "round";
          ctx.globalAlpha = isHeld ? 0.98 : 0.85;
          ctx.stroke();

          // Rounded glowing cap at tail end
          const topPt = pts[pts.length - 1];
          ctx.fillStyle = isHeld ? "#ffffff" : cfg.lightColor;
          ctx.beginPath();
          ctx.arc(topPt.x, topPt.y, topPt.w * 1.15, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 2) Notes descending so their BOTTOM EDGE touches the purple strike line at dtNote === 0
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
        const rx = laneWidths[note.lane] * (0.22 + clamp(depth, 0, 1.08) * 0.21);
        const ry = rx * 0.44;
        // Align BOTTOM of note puck (noteY + ry) directly to yAt(depth) === strikeY at depth === 1
        const noteY = yAt(depth) - ry;
        const fadeIn = prog < 0.12 ? prog / 0.12 : 1;
        const fadeOut =
          dtNote < -0.06 ? clamp(1 - (-dtNote - 0.06) / 0.13, 0, 1) : 1;
        const isLongNote = Boolean(note.duration && note.duration >= 0.25);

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
        ctx.ellipse(noteX, noteY + ry * 0.14, rx * 1.06, ry * 1.08, 0, 0, Math.PI * 2);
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

        // White specular ring (gold-tinted inner halo for long sustain heads)
        ctx.strokeStyle = isLongNote
          ? "rgba(254, 240, 138, 0.96)"
          : "rgba(255,255,255,0.88)";
        ctx.lineWidth = Math.max(1.2, rx * (isLongNote ? 0.15 : 0.12));
        ctx.beginPath();
        ctx.ellipse(noteX, noteY, rx * 0.72, ry * 0.68, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
      }

      // 3) Guitar Hero flame effect on the purple strike line for note hits
      const aliveBursts: FlameBurst[] = [];
      for (const b of burstsRef.current) {
        const age = (now - b.bornAt) / 360;
        if (age >= 1) continue;
        aliveBursts.push(b);
        drawGuitarHeroFlame(
          ctx,
          laneCenterXs[b.lane],
          strikeY,
          laneWidths[b.lane],
          b.color,
          b.lightColor,
          age,
          b.kind === "PERFECT",
          b.seed,
          timeSec,
          false
        );
      }
      burstsRef.current = aliveBursts;

      // 4) Continuous burning Guitar Hero flames for currently held sustain notes
      for (const s of activeSustainsRef.current) {
        const cfg = LANE_CONFIGS[s.lane];
        drawGuitarHeroFlame(
          ctx,
          laneCenterXs[s.lane],
          strikeY,
          laneWidths[s.lane],
          cfg.color,
          cfg.lightColor,
          0.25,
          true,
          s.noteIdx + 7,
          timeSec,
          true
        );
      }

      // Floating judgement popup above the purple strike line
      const j = judgementRef.current;
      if (j) {
        const age = (now - j.bornAt) / 560;
        if (age < 1) {
          const jy = strikeY - 56 - age * 34;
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
  const sustainNoteCount = useMemo(
    () =>
      selectedSong.notes.filter(
        (n) => typeof n.duration === "number" && n.duration >= 0.25
      ).length,
    [selectedSong]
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
      {/* Unified audio element for menu song previews and gameplay playback */}
      <audio
        ref={audioRef}
        preload="auto"
        onPlay={() => {
          if (phaseRef.current === "menu") setIsPreviewPlaying(true);
        }}
        onPause={() => setIsPreviewPlaying(false)}
        onEnded={() => setIsPreviewPlaying(false)}
      />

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
        className={`fixed top-0 inset-x-0 z-[465] h-[50px] flex items-center justify-between px-4 sm:px-5 border-b-2 border-zinc-600/70 bg-zinc-950/90 transition-opacity ${
          isActiveStage
            ? "opacity-100 duration-300 delay-250"
            : "opacity-0 pointer-events-none duration-200"
        }`}
      >
        <div className="flex items-center gap-2.5">
          <img
            src="/media/osScreen/mtosLogo.svg"
            alt=""
            aria-hidden="true"
            className="inline-flex h-6 w-6 object-contain select-none pointer-events-none"
          />
          <h2 className="font-shredder text-lg sm:text-2xl text-purple-300 drop-shadow-[0_2px_12px_rgba(168,85,247,0.55)] leading-none">
            Guitar Shredder
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden md:inline-flex items-center gap-1 border-2 border-zinc-500/70 bg-zinc-900/90 px-2.5 py-0.5 text-[11px] font-medium text-zinc-200">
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
            <span className="ml-0.5 text-zinc-300">• Hold long notes</span>
          </span>
          <button
            type="button"
            onClick={beginClose}
            className="border-2 border-zinc-400/75 bg-zinc-800/90 px-3 py-1 text-xs font-bold uppercase tracking-wider text-zinc-100 hover:border-purple-400 hover:bg-purple-950/80 hover:text-purple-200 transition-colors cursor-pointer"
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

      {/* Menu overlay: Song selector + persistent leaderboard (fits cleanly without scrolling) */}
      {phase === "menu" && (
        <div
          className={`fixed inset-x-0 top-[52px] z-[460] flex items-center justify-center px-3 sm:px-4 py-1.5 overflow-hidden transition-opacity ${
            isActiveStage
              ? "opacity-100 duration-300 delay-250"
              : "opacity-0 pointer-events-none duration-200"
          }`}
          style={{
            bottom: `${Math.max(82, layout.neckH + 18)}px`,
          }}
        >
          <div className="flex max-h-full w-full max-w-[940px] flex-col gap-2 border-4 border-zinc-400/75 border-t-purple-400 bg-zinc-900/92 p-2.5 sm:p-3 shadow-[8px_8px_0px_rgba(126,34,206,0.45)] backdrop-blur-lg overflow-hidden">
            {/* Top: Horizontal draggable & scrollable vinyl record carousel */}
            <GuitarRecordCarousel
              songs={availableSongs}
              selectedSongId={selectedSong.id}
              onSelectSong={setSelectedSongId}
              onDoubleClickSelected={(song) => startSong(song)}
            />

            {/* Bottom row: Selected song details + compact persistent leaderboard */}
            <div className="grid flex-1 min-h-0 grid-cols-12 gap-2.5 items-stretch overflow-hidden">
              <section className="col-span-7 flex min-h-0 flex-col justify-between border-2 border-zinc-600/80 bg-zinc-950/85 p-2.5 sm:p-3 overflow-hidden">
                <div className="min-h-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-shredder truncate text-base sm:text-xl text-white leading-tight">
                        {selectedSong.title}
                      </h3>
                      <div className="mt-0.5 truncate text-[11px] text-zinc-400">
                        {selectedSong.artist}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setIsPreviewMuted((m) => !m)}
                        title={
                          isPreviewMuted
                            ? "Unmute menu song preview"
                            : "Mute menu song preview"
                        }
                        className={`border-2 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                          isPreviewMuted
                            ? "border-zinc-600 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
                            : isPreviewPlaying
                            ? "border-purple-400/80 bg-purple-950/75 text-purple-200 hover:bg-purple-900/80"
                            : "border-zinc-500/80 bg-zinc-900 text-zinc-300 hover:border-purple-400"
                        }`}
                      >
                        {isPreviewMuted
                          ? "♪ Muted"
                          : isPreviewPlaying
                          ? "♫ Previewing"
                          : "♪ Preview"}
                      </button>
                      <span
                        className={`border-2 px-1.5 py-0.5 text-[9px] sm:text-[10px] font-black tracking-wider ${DIFFICULTY_STYLES[selectedSong.difficulty]}`}
                      >
                        {selectedSong.difficulty}
                      </span>
                    </div>
                  </div>
                  <p className="mt-1.5 text-[11px] text-zinc-300 leading-snug line-clamp-2">
                    {selectedSong.description}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-zinc-200">
                    <span className="border-2 border-zinc-600/75 bg-zinc-900 px-1.5 py-0.5">
                      {formatSongDuration(selectedSong.durationSec)}
                    </span>
                    <span className="border-2 border-zinc-600/75 bg-zinc-900 px-1.5 py-0.5">
                      {selectedSong.bpm} BPM
                    </span>
                    <span className="border-2 border-zinc-600/75 bg-zinc-900 px-1.5 py-0.5">
                      {selectedSong.notes.length} notes
                    </span>
                    {sustainNoteCount > 0 && (
                      <span className="border-2 border-purple-500/50 bg-purple-950/40 px-1.5 py-0.5 text-purple-200">
                        {sustainNoteCount} long
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => startSong(selectedSong)}
                  className="font-shredder mt-2 w-full shrink-0 border-2 border-purple-200 bg-gradient-to-r from-purple-600 via-purple-500 to-fuchsia-600 py-1.5 sm:py-2 text-base sm:text-lg tracking-[0.08em] text-white shadow-[4px_4px_0px_rgba(24,24,27,0.95)] hover:brightness-110 active:translate-x-[1px] active:translate-y-[1px] transition-all cursor-pointer"
                >
                  Start Shredding
                </button>
              </section>

              {/* Right column: Persistent leaderboard */}
              <section className="col-span-5 flex min-h-0 flex-col border-2 border-zinc-600/80 bg-zinc-950/85 p-2.5 overflow-hidden">
                <div className="mb-1.5 flex shrink-0 items-center justify-between gap-2">
                  <h3 className="font-shredder text-sm sm:text-base text-purple-200 leading-none">
                    Leaderboard
                  </h3>
                  <div className="inline-flex border-2 border-zinc-500/75 bg-zinc-900 p-0.5 text-[9px] sm:text-[10px] font-bold">
                    <button
                      type="button"
                      onClick={() => setLbScope("song")}
                      className={`px-1.5 py-0.5 uppercase tracking-wider transition-colors cursor-pointer ${
                        lbScope === "song"
                          ? "bg-purple-600 text-white"
                          : "text-zinc-400 hover:text-zinc-100"
                      }`}
                    >
                      Song
                    </button>
                    <button
                      type="button"
                      onClick={() => setLbScope("all")}
                      className={`px-1.5 py-0.5 uppercase tracking-wider transition-colors cursor-pointer ${
                        lbScope === "all"
                          ? "bg-purple-600 text-white"
                          : "text-zinc-400 hover:text-zinc-100"
                      }`}
                    >
                      All
                    </button>
                  </div>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto space-y-1 pr-1">
                  {lbLoading ? (
                    <div className="py-4 text-center text-xs text-zinc-400">
                      Loading scores...
                    </div>
                  ) : visibleLeaderboard.length === 0 ? (
                    <div className="py-4 text-center text-xs text-zinc-400">
                      No scores yet. Be the first to shred!
                    </div>
                  ) : (
                    visibleLeaderboard.map((entry, idx) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between gap-2 border-2 border-zinc-700/75 bg-zinc-900/85 px-2 py-0.5 text-[11px]"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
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
                            <div className="truncate text-[9px] text-zinc-400">
                              {lbScope === "all"
                                ? `${songTitleById.get(entry.songId) ?? entry.songId} • `
                                : ""}
                              {entry.accuracy.toFixed(1)}% • {entry.maxStreak}x
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="font-black tabular-nums text-purple-200">
                            {entry.score.toLocaleString()}
                          </span>
                          <span
                            className={`border-2 px-1 py-0 text-[9px] font-black ${GRADE_STYLES[entry.grade]}`}
                          >
                            {entry.grade}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="mt-1.5 pt-1 border-t-2 border-zinc-700/75 flex shrink-0 items-center justify-between text-[9px] text-zinc-400">
                  <span>
                    {lbStorage === "server"
                      ? "Saved globally"
                      : "Saved locally"}
                  </span>
                  <span>1–5 + Space • Hold long</span>
                </div>
              </section>
            </div>
          </div>
        </div>
      )}

      {/* Results & save-to-leaderboard overlay */}
      {phase === "results" && (
        <div
          className={`fixed inset-x-0 top-[52px] z-[460] flex items-center justify-center px-3 sm:px-4 py-1.5 overflow-hidden transition-opacity ${
            isActiveStage
              ? "opacity-100 duration-300 delay-250"
              : "opacity-0 pointer-events-none duration-200"
          }`}
          style={{
            bottom: `${Math.max(82, layout.neckH + 18)}px`,
          }}
        >
          <div className="flex max-h-full w-full max-w-[780px] flex-col overflow-hidden border-4 border-zinc-400/75 border-t-purple-400 bg-zinc-900/94 p-4 shadow-[8px_8px_0px_rgba(126,34,206,0.45)] backdrop-blur-lg">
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
            <div className="mt-3 flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1">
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
