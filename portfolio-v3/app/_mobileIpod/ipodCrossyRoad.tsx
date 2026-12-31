"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import type { IpodGameAction, IpodGameHandle } from "./ipodGamesTypes";
import { IPOD_BTN, IPOD_BTN_DARK } from "./ipodUi";

const BEST_SCORE_KEY = "mtos_ipod_crossy_best";
const COLS = 9;
const MIN_COL = 0;
const MAX_COL = COLS - 1;
const HOP_DURATION_MS = 110;
const MICHAEL_RECORD = 665;

type GamePhase = "title" | "playing" | "paused" | "gameover";
type LaneKind = "grass" | "road" | "river" | "rail";

interface CharacterSpec {
  id: string;
  name: string;
  body: string;
  accent: string;
  detail: string;
}

const CHARACTERS: readonly CharacterSpec[] = [
  { id: "chicken", name: "Chicken", body: "#ffffff", accent: "#ef4444", detail: "#f59e0b" },
  { id: "mike", name: "Pixel Mike", body: "#3b82f6", accent: "#fcd34d", detail: "#451a03" },
  { id: "floppy", name: "Floppy", body: "#2563eb", accent: "#cbd5e1", detail: "#1e293b" },
  { id: "ipod", name: "Mini iPod", body: "#27272a", accent: "#e4e4e7", detail: "#71717a" },
];

interface Mover {
  x: number; // in tile units (can be fractional)
  width: number; // in tile units
  color: string;
  kind: "car" | "truck" | "pc" | "log";
}

interface Lane {
  row: number;
  kind: LaneKind;
  dir: 1 | -1;
  speed: number; // tiles per second
  obstacles: Set<number>; // grass trees/rocks/mugs
  coins: Set<number>;
  movers: Mover[];
  // Rail state
  trainTimer: number;
  trainPeriod: number;
  trainWarned: boolean;
  trainX: number | null;
}

interface GameState {
  phase: GamePhase;
  playerCol: number;
  playerRow: number;
  visualX: number;
  visualY: number;
  hopProgress: number; // 1 = idle, 0..1 = hopping
  hopFromX: number;
  hopFromY: number;
  hopToX: number;
  hopToY: number;
  facing: "up" | "down" | "left" | "right";
  score: number;
  maxRow: number;
  coins: number;
  bestScore: number;
  isNewBest: boolean;
  deathReason: string;
  cameraRow: number;
  time: number;
  lanes: Map<number, Lane>;
  highestGeneratedRow: number;
  startedMoving: boolean;
  characterIndex: number;
}

function loadBestScore(): number {
  try {
    const raw = window.localStorage.getItem(BEST_SCORE_KEY);
    const parsed = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(value: number): void {
  try {
    window.localStorage.setItem(BEST_SCORE_KEY, String(value));
  } catch {
    // Ignore storage failures
  }
}

function generateLane(row: number, prevKind: LaneKind | null): Lane {
  if (row <= 1) {
    const obstacles = new Set<number>();
    if (row < 0) {
      obstacles.add(0);
      obstacles.add(COLS - 1);
    }
    return {
      row,
      kind: "grass",
      dir: 1,
      speed: 0,
      obstacles,
      coins: new Set<number>(),
      movers: [],
      trainTimer: 0,
      trainPeriod: 6,
      trainWarned: false,
      trainX: null,
    };
  }

  const diff = Math.min(1, row / 90);
  const r = Math.random();
  let kind: LaneKind = "grass";

  if (prevKind === "rail") {
    kind = r < 0.65 ? "grass" : "road";
  } else if (row > 5 && r < 0.1 + diff * 0.04) {
    kind = "rail";
  } else if (r < 0.34 + diff * 0.08) {
    kind = "road";
  } else if (row > 3 && r < 0.54 + diff * 0.06) {
    kind = "river";
  } else {
    kind = "grass";
  }

  const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
  const obstacles = new Set<number>();
  const coins = new Set<number>();
  const movers: Mover[] = [];

  if (kind === "grass") {
    const count = 1 + Math.floor(Math.random() * 3);
    // Keep at least two middle-ish escape columns clear so lanes never wall off the player
    const safeCol = 2 + Math.floor(Math.random() * (COLS - 4));
    while (obstacles.size < count) {
      const c = Math.floor(Math.random() * COLS);
      if (c === safeCol || c === Math.min(MAX_COL, safeCol + 1)) continue;
      obstacles.add(c);
    }
    if (Math.random() < 0.28) {
      coins.add(safeCol);
    }
  } else if (kind === "road") {
    const speed = (1.6 + Math.random() * 1.9) * (1 + diff * 0.65);
    const carCount = 2 + (Math.random() < 0.45 ? 1 : 0);
    const spacing = COLS / carCount;
    const carColors = ["#ef4444", "#f59e0b", "#3b82f6", "#e4e4e7", "#7c3aed"];
    for (let i = 0; i < carCount; i++) {
      const roll = Math.random();
      const moverKind: Mover["kind"] =
        roll < 0.22 ? "pc" : roll < 0.45 ? "truck" : "car";
      const width = moverKind === "truck" ? 2.1 : moverKind === "pc" ? 1.25 : 1.45;
      const startX = -1 + i * spacing + Math.random() * 0.7;
      movers.push({
        x: startX,
        width,
        color:
          moverKind === "pc"
            ? "#d4d4d8"
            : carColors[Math.floor(Math.random() * carColors.length)],
        kind: moverKind,
      });
    }
    if (Math.random() < 0.22) {
      coins.add(1 + Math.floor(Math.random() * (COLS - 2)));
    }
    return {
      row,
      kind,
      dir,
      speed,
      obstacles,
      coins,
      movers,
      trainTimer: 0,
      trainPeriod: 6,
      trainWarned: false,
      trainX: null,
    };
  } else if (kind === "river") {
    const speed = (1.25 + Math.random() * 1.15) * (1 + diff * 0.45);
    const logCount = 2 + (Math.random() < 0.5 ? 1 : 0);
    const spacing = (COLS + 2) / logCount;
    for (let i = 0; i < logCount; i++) {
      movers.push({
        x: -1 + i * spacing + Math.random() * 0.4,
        width: 2.1 + Math.random() * 0.85,
        color: "#92400e",
        kind: "log",
      });
    }
    return {
      row,
      kind,
      dir,
      speed,
      obstacles,
      coins,
      movers,
      trainTimer: 0,
      trainPeriod: 6,
      trainWarned: false,
      trainX: null,
    };
  } else {
    // Rail lane (MTOS Express)
    const trainPeriod = 4.6 + Math.random() * 2.8;
    return {
      row,
      kind: "rail",
      dir,
      speed: 19,
      obstacles,
      coins,
      movers,
      trainTimer: 1.5 + Math.random() * 2.4,
      trainPeriod,
      trainWarned: false,
      trainX: null,
    };
  }

  return {
    row,
    kind,
    dir,
    speed: 0,
    obstacles,
    coins,
    movers,
    trainTimer: 0,
    trainPeriod: 6,
    trainWarned: false,
    trainX: null,
  };
}

function createInitialState(characterIndex = 0, bestScore = 0): GameState {
  const lanes = new Map<number, Lane>();
  let prev: LaneKind | null = null;
  for (let row = -3; row <= 22; row++) {
    const lane = generateLane(row, prev);
    lanes.set(row, lane);
    prev = lane.kind;
  }
  return {
    phase: "title",
    playerCol: 4,
    playerRow: 0,
    visualX: 4,
    visualY: 0,
    hopProgress: 1,
    hopFromX: 4,
    hopFromY: 0,
    hopToX: 4,
    hopToY: 0,
    facing: "up",
    score: 0,
    maxRow: 0,
    coins: 0,
    bestScore,
    isNewBest: false,
    deathReason: "",
    cameraRow: 1.8,
    time: 0,
    lanes,
    highestGeneratedRow: 22,
    startedMoving: false,
    characterIndex,
  };
}

const IpodCrossyRoad = forwardRef<IpodGameHandle>(function IpodCrossyRoad(_, ref) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const mutedRef = useRef(false);
  const stateRef = useRef<GameState>(createInitialState(0, 0));

  const [uiSnapshot, setUiSnapshot] = useState({
    phase: "title" as GamePhase,
    score: 0,
    bestScore: 0,
    coins: 0,
    isNewBest: false,
    deathReason: "",
    characterIndex: 0,
    muted: false,
  });

  const syncUi = useCallback(() => {
    const s = stateRef.current;
    setUiSnapshot({
      phase: s.phase,
      score: s.score,
      bestScore: s.bestScore,
      coins: s.coins,
      isNewBest: s.isNewBest,
      deathReason: s.deathReason,
      characterIndex: s.characterIndex,
      muted: mutedRef.current,
    });
  }, []);

  const playTone = useCallback(
    (
      freqStart: number,
      freqEnd: number,
      durationSec: number,
      type: OscillatorType = "square",
      volume = 0.055
    ) => {
      if (mutedRef.current) return;
      try {
        const win = window as typeof globalThis & {
          webkitAudioContext?: typeof AudioContext;
        };
        const AudioCtx = win.AudioContext ?? win.webkitAudioContext;
        if (!AudioCtx) return;
        if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") {
          void ctx.resume().catch(() => {});
        }
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freqStart, now);
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(40, freqEnd),
          now + durationSec
        );
        gain.gain.setValueAtTime(volume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + durationSec + 0.01);
      } catch {
        // Ignore audio errors
      }
    },
    []
  );

  const triggerGameOver = useCallback(
    (reason: string) => {
      const s = stateRef.current;
      if (s.phase !== "playing") return;
      s.phase = "gameover";
      s.deathReason = reason;
      if (s.score > s.bestScore) {
        s.bestScore = s.score;
        s.isNewBest = true;
        saveBestScore(s.bestScore);
        playTone(523, 1046, 0.25, "square", 0.06);
      } else {
        playTone(reason.includes("stream") ? 280 : 180, 65, 0.28, "sawtooth", 0.06);
      }
      syncUi();
    },
    [playTone, syncUi]
  );

  const startGame = useCallback(() => {
    const prev = stateRef.current;
    const best = Math.max(prev.bestScore, loadBestScore());
    const next = createInitialState(prev.characterIndex, best);
    next.phase = "playing";
    stateRef.current = next;
    playTone(392, 660, 0.12, "square", 0.05);
    syncUi();
  }, [playTone, syncUi]);

  const tryHop = useCallback(
    (dx: number, dy: number, facing: GameState["facing"]) => {
      const s = stateRef.current;
      if (s.phase !== "playing") return;
      if (s.hopProgress < 0.72) return;

      const targetCol = Math.round(s.visualX) + dx;
      const targetRow = s.playerRow + dy;
      s.facing = facing;

      if (targetCol < MIN_COL || targetCol > MAX_COL || targetRow < -1) {
        playTone(130, 95, 0.05, "triangle", 0.04);
        return;
      }

      const targetLane = s.lanes.get(targetRow);
      if (targetLane && targetLane.kind === "grass" && targetLane.obstacles.has(targetCol)) {
        playTone(130, 95, 0.05, "triangle", 0.04);
        return;
      }

      s.hopFromX = s.visualX;
      s.hopFromY = s.visualY;
      s.hopToX = targetCol;
      s.hopToY = targetRow;
      s.hopProgress = 0;
      s.playerCol = targetCol;
      s.playerRow = targetRow;
      if (dy > 0) s.startedMoving = true;

      if (targetRow > s.maxRow) {
        s.maxRow = targetRow;
        s.score = targetRow;
        if (s.score > s.bestScore) {
          s.bestScore = s.score;
          s.isNewBest = true;
          saveBestScore(s.bestScore);
        }
        syncUi();
      }

      // Generate ahead
      while (s.highestGeneratedRow < s.playerRow + 24) {
        const nextRow = s.highestGeneratedRow + 1;
        const prevLane = s.lanes.get(s.highestGeneratedRow);
        s.lanes.set(nextRow, generateLane(nextRow, prevLane?.kind ?? null));
        s.highestGeneratedRow = nextRow;
      }
      // Trim far-behind lanes
      for (const key of s.lanes.keys()) {
        if (key < s.cameraRow - 8) s.lanes.delete(key);
      }

      playTone(320, 560, 0.075, "triangle", 0.05);
    },
    [playTone, syncUi]
  );

  const sendInput = useCallback(
    (action: IpodGameAction) => {
      const s = stateRef.current;

      if (s.phase === "title") {
        if (action === "left") {
          s.characterIndex =
            (s.characterIndex - 1 + CHARACTERS.length) % CHARACTERS.length;
          playTone(440, 520, 0.05, "triangle", 0.04);
          syncUi();
        } else if (action === "right") {
          s.characterIndex = (s.characterIndex + 1) % CHARACTERS.length;
          playTone(440, 520, 0.05, "triangle", 0.04);
          syncUi();
        } else if (action === "select" || action === "up") {
          startGame();
        }
        return;
      }

      if (s.phase === "gameover") {
        if (action === "select" || action === "up") {
          startGame();
        }
        return;
      }

      if (s.phase === "paused") {
        if (action === "pause" || action === "select") {
          s.phase = "playing";
          syncUi();
        }
        return;
      }

      // Playing
      if (action === "up" || action === "select") tryHop(0, 1, "up");
      else if (action === "down") tryHop(0, -1, "down");
      else if (action === "left") tryHop(-1, 0, "left");
      else if (action === "right") tryHop(1, 0, "right");
      else if (action === "pause") {
        s.phase = "paused";
        syncUi();
      }
    },
    [playTone, startGame, syncUi, tryHop]
  );

  useImperativeHandle(ref, () => ({ sendInput }), [sendInput]);

  // Load saved best score on mount
  useEffect(() => {
    const saved = loadBestScore();
    if (saved > 0) {
      stateRef.current.bestScore = saved;
      const timer = window.setTimeout(() => syncUi(), 0);
      return () => window.clearTimeout(timer);
    }
  }, [syncUi]);

  // Game loop & Canvas renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 320;
    let height = 380;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(120, Math.floor(rect.width));
      height = Math.max(120, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let lastNow = performance.now();

    const drawFrame = (s: GameState) => {
      const tileW = width / COLS;
      const tileH = Math.max(30, tileW * 0.96);
      const playerScreenY = height * 0.68;

      const rowToY = (row: number) => playerScreenY - (row - s.cameraRow) * tileH;

      ctx.fillStyle = "#5ba84e";
      ctx.fillRect(0, 0, width, height);

      const minRow = Math.floor(s.cameraRow - (height - playerScreenY) / tileH) - 2;
      const maxRow = Math.ceil(s.cameraRow + playerScreenY / tileH) + 2;

      for (let row = minRow; row <= maxRow; row++) {
        const lane = s.lanes.get(row);
        if (!lane) continue;
        const y = rowToY(row);
        const top = y - tileH * 0.5;

        // Ground strip
        if (lane.kind === "grass") {
          ctx.fillStyle = row % 2 === 0 ? "#86c85e" : "#7bbd54";
          ctx.fillRect(0, top, width, tileH + 1);
          ctx.fillStyle = "rgba(0,0,0,0.06)";
          ctx.fillRect(0, top + tileH - 3, width, 3);
        } else if (lane.kind === "road") {
          ctx.fillStyle = "#3f3f46";
          ctx.fillRect(0, top, width, tileH + 1);
          ctx.fillStyle = "#52525b";
          ctx.fillRect(0, top, width, 2);
          ctx.fillRect(0, top + tileH - 2, width, 2);
          // Dashed center stripes
          ctx.fillStyle = "#e4e4e7";
          for (let c = 0; c < COLS; c++) {
            ctx.fillRect(c * tileW + tileW * 0.2, y - 1.5, tileW * 0.45, 3);
          }
        } else if (lane.kind === "river") {
          ctx.fillStyle = "#2563eb";
          ctx.fillRect(0, top, width, tileH + 1);
          // Subtle animated wave shimmer
          ctx.fillStyle = "rgba(147,197,253,0.45)";
          const waveShift = (s.time * 18 * lane.dir) % tileW;
          for (let c = -1; c <= COLS; c++) {
            ctx.fillRect(c * tileW + waveShift, y - tileH * 0.2, tileW * 0.38, 3);
            ctx.fillRect(c * tileW - waveShift * 0.5, y + tileH * 0.16, tileW * 0.28, 2.5);
          }
        } else {
          // Rail lane
          ctx.fillStyle = "#57534e";
          ctx.fillRect(0, top, width, tileH + 1);
          // Wooden ties
          ctx.fillStyle = "#78350f";
          for (let c = 0; c < COLS; c++) {
            ctx.fillRect(c * tileW + tileW * 0.35, top + 4, tileW * 0.3, tileH - 8);
          }
          // Steel rails
          ctx.fillStyle = "#d4d4d8";
          ctx.fillRect(0, top + tileH * 0.26, width, 3.5);
          ctx.fillRect(0, top + tileH * 0.72, width, 3.5);

          // Warning signal post on right/left
          const blink = Math.floor(s.time * 10) % 2 === 0;
          ctx.fillStyle = "#18181b";
          ctx.fillRect(4, top + 2, 10, tileH - 4);
          ctx.fillStyle = lane.trainWarned && blink ? "#ef4444" : "#450a0a";
          ctx.beginPath();
          ctx.arc(9, y - 4, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = lane.trainWarned && !blink ? "#ef4444" : "#450a0a";
          ctx.beginPath();
          ctx.arc(9, y + 6, 4, 0, Math.PI * 2);
          ctx.fill();
        }

        // Movers (logs / vehicles)
        for (const mover of lane.movers) {
          const mx = mover.x * tileW;
          const mw = mover.width * tileW;
          if (lane.kind === "river") {
            ctx.fillStyle = "#78350f";
            ctx.fillRect(mx, top + 7, mw, tileH - 12);
            ctx.fillStyle = "#b45309";
            ctx.fillRect(mx + 2, top + 5, mw - 4, tileH - 16);
            ctx.fillStyle = "#92400e";
            ctx.fillRect(mx + 6, y - 3, mw - 12, 2);
          } else if (mover.kind === "pc") {
            // Retro PC tower truck
            ctx.fillStyle = "rgba(0,0,0,0.28)";
            ctx.fillRect(mx + 2, top + tileH - 7, mw - 2, 6);
            ctx.fillStyle = "#e4e4e7";
            ctx.fillRect(mx, top + 6, mw, tileH - 14);
            ctx.fillStyle = "#27272a";
            ctx.fillRect(mx + 5, top + 10, mw - 10, tileH * 0.34);
            ctx.fillStyle = "#4ade80";
            ctx.fillRect(mx + mw - 10, top + tileH - 15, 4, 4);
          } else {
            ctx.fillStyle = "rgba(0,0,0,0.3)";
            ctx.fillRect(mx + 2, top + tileH - 7, mw - 2, 6);
            ctx.fillStyle = mover.color;
            ctx.fillRect(mx, top + 6, mw, tileH - 14);
            // Windshield
            ctx.fillStyle = "#bae6fd";
            const winX = lane.dir === 1 ? mx + mw * 0.62 : mx + mw * 0.1;
            ctx.fillRect(winX, top + 10, mw * 0.28, tileH - 22);
            // Headlights
            ctx.fillStyle = "#fef08a";
            const lightX = lane.dir === 1 ? mx + mw - 3 : mx;
            ctx.fillRect(lightX, top + 9, 3, 4);
            ctx.fillRect(lightX, top + tileH - 18, 3, 4);
          }
        }

        // Train
        if (lane.kind === "rail" && lane.trainX !== null) {
          const tx = lane.trainX * tileW;
          const tw = 6.5 * tileW;
          ctx.fillStyle = "#18181b";
          ctx.fillRect(tx, top + 3, tw, tileH - 6);
          ctx.fillStyle = "#ef4444";
          ctx.fillRect(tx + 2, top + 5, tw - 4, 5);
          ctx.fillStyle = "#fef08a";
          for (let i = 0; i < 6; i++) {
            ctx.fillRect(tx + 10 + i * tileW, top + 14, tileW * 0.62, tileH - 24);
          }
          ctx.fillStyle = "#e4e4e7";
          ctx.font = "bold 9px monospace";
          ctx.fillText("MTOS EXPRESS", tx + 14, top + tileH - 9);
        }

        // Grass obstacles (XP trees / rocks)
        if (lane.kind === "grass") {
          for (const col of lane.obstacles) {
            const ox = col * tileW + tileW * 0.5;
            if ((row + col) % 3 === 0) {
              // Rock
              ctx.fillStyle = "#71717a";
              ctx.fillRect(ox - tileW * 0.3, y - tileH * 0.16, tileW * 0.6, tileH * 0.42);
              ctx.fillStyle = "#a1a1aa";
              ctx.fillRect(ox - tileW * 0.24, y - tileH * 0.22, tileW * 0.48, tileH * 0.22);
            } else {
              // Pixel tree
              ctx.fillStyle = "rgba(0,0,0,0.18)";
              ctx.beginPath();
              ctx.ellipse(ox, y + tileH * 0.26, tileW * 0.3, tileH * 0.13, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = "#78350f";
              ctx.fillRect(ox - tileW * 0.11, y - tileH * 0.02, tileW * 0.22, tileH * 0.3);
              ctx.fillStyle = "#166534";
              ctx.fillRect(ox - tileW * 0.32, y - tileH * 0.36, tileW * 0.64, tileH * 0.4);
              ctx.fillStyle = "#22c55e";
              ctx.fillRect(ox - tileW * 0.24, y - tileH * 0.44, tileW * 0.48, tileH * 0.24);
            }
          }
        }

        // Coins / Floppy pickups
        for (const col of lane.coins) {
          const cx = col * tileW + tileW * 0.5;
          const bob = Math.sin(s.time * 6 + row) * 2.5;
          ctx.fillStyle = "#f59e0b";
          ctx.beginPath();
          ctx.arc(cx, y + bob, tileW * 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#fef08a";
          ctx.beginPath();
          ctx.arc(cx, y + bob, tileW * 0.11, 0, Math.PI * 2);
          ctx.fill();
        }

        // Player character (drawn on its current row for crisp depth layering)
        const roundedVisualRow = Math.round(s.visualY);
        if (row === roundedVisualRow && s.phase !== "gameover") {
          const char = CHARACTERS[s.characterIndex] ?? CHARACTERS[0];
          const px = s.visualX * tileW + tileW * 0.5;
          const py = rowToY(s.visualY);
          const hopArc = s.hopProgress < 1 ? Math.sin(s.hopProgress * Math.PI) * tileH * 0.48 : 0;
          const squash = s.hopProgress < 1 ? 1 + Math.sin(s.hopProgress * Math.PI) * 0.12 : 1;

          // Shadow
          ctx.fillStyle = "rgba(0,0,0,0.28)";
          ctx.beginPath();
          ctx.ellipse(
            px,
            py + tileH * 0.22,
            tileW * (0.28 - hopArc / (tileH * 3.5)),
            tileH * 0.12,
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();

          const bw = tileW * 0.56 * squash;
          const bh = tileH * 0.56 / squash;
          const bx = px - bw / 2;
          const by = py - bh / 2 - hopArc;

          // Character body
          ctx.fillStyle = char.body;
          ctx.fillRect(bx, by, bw, bh);
          ctx.strokeStyle = "#18181b";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(bx, by, bw, bh);

          // Character details
          if (char.id === "chicken") {
            ctx.fillStyle = char.accent;
            ctx.fillRect(px - 3, by - 4, 6, 5);
            ctx.fillStyle = char.detail;
            ctx.fillRect(px - 3, by + bh * 0.44, 6, 4);
          } else if (char.id === "mike") {
            ctx.fillStyle = char.detail;
            ctx.fillRect(bx + 1, by, bw - 2, bh * 0.28);
            ctx.fillStyle = char.accent;
            ctx.fillRect(bx + 3, by + bh * 0.28, bw - 6, bh * 0.34);
          } else if (char.id === "floppy") {
            ctx.fillStyle = char.accent;
            ctx.fillRect(bx + 4, by + 2, bw - 8, bh * 0.35);
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(bx + 3, by + bh * 0.52, bw - 6, bh * 0.38);
          } else {
            ctx.fillStyle = char.accent;
            ctx.fillRect(bx + 3, by + 3, bw - 6, bh * 0.38);
            ctx.fillStyle = char.detail;
            ctx.beginPath();
            ctx.arc(px, by + bh * 0.72, bw * 0.22, 0, Math.PI * 2);
            ctx.fill();
          }

          // Eyes
          ctx.fillStyle = "#18181b";
          const eyeOff = s.facing === "left" ? -3 : s.facing === "right" ? 3 : 0;
          ctx.fillRect(px - 4 + eyeOff, by + bh * 0.28, 2.5, 2.5);
          ctx.fillRect(px + 2 + eyeOff, by + bh * 0.28, 2.5, 2.5);
        }
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      const s = stateRef.current;

      if (s.phase !== "paused") {
        s.time += dt;

        // Animate movers & trains even on title screen for lively arcade background
        for (const lane of s.lanes.values()) {
          if (lane.kind === "road" || lane.kind === "river") {
            for (const m of lane.movers) {
              m.x += lane.dir * lane.speed * dt;
              if (lane.dir === 1 && m.x > COLS + 1.5) m.x = -m.width - 1.2;
              if (lane.dir === -1 && m.x < -m.width - 1.5) m.x = COLS + 1.2;
            }
          } else if (lane.kind === "rail") {
            if (lane.trainX !== null) {
              lane.trainX += lane.dir * lane.speed * dt;
              if (lane.trainX > COLS + 7 || lane.trainX < -13) {
                lane.trainX = null;
                lane.trainWarned = false;
                lane.trainTimer = lane.trainPeriod;
              }
            } else {
              lane.trainTimer -= dt;
              if (lane.trainTimer <= 1.2 && !lane.trainWarned) {
                lane.trainWarned = true;
                if (s.phase === "playing" && Math.abs(lane.row - s.playerRow) <= 4) {
                  playTone(880, 740, 0.14, "sine", 0.035);
                }
              }
              if (lane.trainTimer <= 0) {
                lane.trainX = lane.dir === 1 ? -7.2 : COLS + 0.8;
              }
            }
          }
        }
      }

      if (s.phase === "playing") {
        // Hop interpolation
        if (s.hopProgress < 1) {
          s.hopProgress = Math.min(1, s.hopProgress + (dt * 1000) / HOP_DURATION_MS);
          const t = s.hopProgress;
          const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          s.visualX = s.hopFromX + (s.hopToX - s.hopFromX) * eased;
          s.visualY = s.hopFromY + (s.hopToY - s.hopFromY) * eased;
        }

        // Camera gently tracks forward + applies scroll pressure once moving
        if (s.startedMoving) {
          const scrollRate = 0.62 + Math.min(1.05, s.score / 110);
          s.cameraRow += scrollRate * dt;
        }
        const desiredCam = s.playerRow + 1.8;
        if (desiredCam > s.cameraRow) {
          s.cameraRow += (desiredCam - s.cameraRow) * Math.min(1, dt * 6);
        }

        // Off-screen bottom death check
        if (s.startedMoving && s.playerRow < s.cameraRow - 3.6) {
          triggerGameOver("Left behind by MTOS!");
        }

        const lane = s.lanes.get(s.playerRow);
        if (lane && s.hopProgress >= 0.92) {
          // Coin pickup
          const colIdx = Math.round(s.visualX);
          if (lane.coins.has(colIdx)) {
            lane.coins.delete(colIdx);
            s.coins += 1;
            playTone(784, 1175, 0.1, "square", 0.045);
            syncUi();
          }

          if (lane.kind === "river") {
            let onLog = false;
            const centerX = s.visualX + 0.5;
            for (const m of lane.movers) {
              if (centerX >= m.x - 0.12 && centerX <= m.x + m.width + 0.12) {
                onLog = true;
                break;
              }
            }
            if (!onLog) {
              triggerGameOver("Fell in the data stream!");
            } else {
              s.visualX += lane.dir * lane.speed * dt;
              s.playerCol = Math.round(s.visualX);
              if (s.visualX < -0.55 || s.visualX > COLS - 0.45) {
                triggerGameOver("Swept off the edge!");
              }
            }
          } else if (lane.kind === "road") {
            const pLeft = s.visualX + 0.22;
            const pRight = s.visualX + 0.78;
            for (const m of lane.movers) {
              if (pRight > m.x && pLeft < m.x + m.width) {
                triggerGameOver("Bonked by traffic!");
                break;
              }
            }
          } else if (lane.kind === "rail" && lane.trainX !== null) {
            const pLeft = s.visualX + 0.2;
            const pRight = s.visualX + 0.8;
            if (pRight > lane.trainX && pLeft < lane.trainX + 6.5) {
              triggerGameOver("Hit by MTOS Express!");
            }
          }
        }
      } else if (s.phase === "title") {
        s.cameraRow = 2.2;
      }

      drawFrame(s);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      ro.disconnect();
      window.cancelAnimationFrame(rafId);
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [playTone, syncUi, triggerGameOver]);

  const activeChar = CHARACTERS[uiSnapshot.characterIndex] ?? CHARACTERS[0];

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden bg-[#5ba84e] select-none"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />

      {/* Playing HUD */}
      {uiSnapshot.phase !== "title" && (
        <div className="pointer-events-none absolute inset-x-0 top-0 p-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="rounded-full bg-white/90 border border-[#d4d4d8] px-2.5 py-0.5 text-[11px] font-bold text-[#18181b] tabular-nums shadow-sm">
              {uiSnapshot.score}
            </span>
            <span className="rounded-full bg-black/60 text-white px-2 py-0.5 text-[9.5px] font-semibold tabular-nums">
              BEST {uiSnapshot.bestScore}
            </span>
            <span className="rounded-full bg-amber-100/95 border border-amber-400 px-2 py-0.5 text-[9.5px] font-bold text-amber-900 tabular-nums">
              ● {uiSnapshot.coins}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              mutedRef.current = !mutedRef.current;
              syncUi();
            }}
            aria-label={uiSnapshot.muted ? "Unmute game audio" : "Mute game audio"}
            className="pointer-events-auto rounded-full bg-white/90 border border-[#a1a1aa] w-7 h-7 flex items-center justify-center text-[11px] cursor-pointer shadow-sm"
          >
            {uiSnapshot.muted ? "🔇" : "🔊"}
          </button>
        </div>
      )}

      {/* Title Overlay */}
      {uiSnapshot.phase === "title" && (
        <div className="absolute inset-0 bg-black/35 backdrop-blur-[1px] flex items-center justify-center p-3">
          <div className="w-full max-w-[270px] rounded-[12px] border border-[#a1a1aa] bg-white/95 p-3.5 text-center shadow-xl space-y-2.5">
            <div className="space-y-0.5">
              <div className="text-[9px] font-bold uppercase tracking-widest text-[#71717a]">
                Mobile Exclusive
              </div>
              <h2 className="text-[20px] font-black tracking-tight text-[#18181b] leading-none">
                MTOS CROSSY
              </h2>
              <p className="text-[10.5px] text-[#52525b]">
                Can you beat Michael&apos;s {MICHAEL_RECORD}?
              </p>
            </div>

            <div className="rounded-[8px] border border-[#d4d4d8] bg-[#f4f4f5] px-2.5 py-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => sendInput("left")}
                className={`${IPOD_BTN} w-7 h-7 text-[11px] font-bold`}
                aria-label="Previous character"
              >
                ◀
              </button>
              <div className="flex flex-col items-center gap-1">
                <div
                  className="w-7 h-7 rounded-[4px] border-2 border-[#18181b] shadow-sm"
                  style={{ backgroundColor: activeChar.body }}
                />
                <span className="text-[10.5px] font-bold text-[#18181b]">
                  {activeChar.name}
                </span>
              </div>
              <button
                type="button"
                onClick={() => sendInput("right")}
                className={`${IPOD_BTN} w-7 h-7 text-[11px] font-bold`}
                aria-label="Next character"
              >
                ▶
              </button>
            </div>

            <div className="flex items-center justify-center text-[10px] font-semibold text-[#52525b] tabular-nums">
              Best Score: {uiSnapshot.bestScore}
            </div>

            <button
              type="button"
              onClick={startGame}
              className={`${IPOD_BTN_DARK} w-full py-2 text-[11.5px] font-bold`}
            >
              Press ● to Play
            </button>
            <p className="text-[9.5px] text-[#71717a]">
              Use Click Wheel arrows (▲ ▼ ◀ ▶) to hop
            </p>
          </div>
        </div>
      )}

      {/* Pause Overlay */}
      {uiSnapshot.phase === "paused" && (
        <div className="absolute inset-0 bg-black/45 flex items-center justify-center p-3">
          <div className="w-full max-w-[230px] rounded-[12px] border border-[#a1a1aa] bg-white p-3.5 text-center shadow-xl space-y-2.5">
            <h2 className="text-[16px] font-bold text-[#18181b]">Paused</h2>
            <p className="text-[11px] text-[#52525b] tabular-nums">
              Score: {uiSnapshot.score} • Coins: {uiSnapshot.coins}
            </p>
            <button
              type="button"
              onClick={() => sendInput("pause")}
              className={`${IPOD_BTN_DARK} w-full py-1.5 text-[11px] font-semibold`}
            >
              Resume
            </button>
          </div>
        </div>
      )}

      {/* Game Over Overlay */}
      {uiSnapshot.phase === "gameover" && (
        <div className="absolute inset-0 bg-black/45 flex items-center justify-center p-3">
          <div className="w-full max-w-[250px] rounded-[12px] border border-[#a1a1aa] bg-white p-3.5 text-center shadow-xl space-y-2.5">
            {uiSnapshot.score > MICHAEL_RECORD ? (
              <span className="inline-block rounded-full bg-[#18181b] text-white px-2.5 py-0.5 text-[9px] font-bold">
                BEAT {MICHAEL_RECORD}!
              </span>
            ) : uiSnapshot.isNewBest ? (
              <span className="inline-block rounded-full bg-[#27272a] text-white px-2.5 py-0.5 text-[9px] font-bold">
                NEW BEST!
              </span>
            ) : null}

            <div className="space-y-0.5">
              <h2 className="text-[18px] font-black text-[#18181b]">Game Over</h2>
              <p className="text-[10.5px] text-[#52525b]">{uiSnapshot.deathReason}</p>
            </div>

            <div className="grid grid-cols-3 gap-1.5 rounded-[8px] border border-[#d4d4d8] bg-[#f4f4f5] p-2 tabular-nums">
              <div>
                <div className="text-[8.5px] font-bold text-[#71717a]">SCORE</div>
                <div className="text-[14px] font-bold text-[#18181b]">
                  {uiSnapshot.score}
                </div>
              </div>
              <div>
                <div className="text-[8.5px] font-bold text-[#71717a]">BEST</div>
                <div className="text-[14px] font-bold text-[#18181b]">
                  {uiSnapshot.bestScore}
                </div>
              </div>
              <div>
                <div className="text-[8.5px] font-bold text-[#71717a]">COINS</div>
                <div className="text-[14px] font-bold text-[#18181b]">
                  {uiSnapshot.coins}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={startGame}
              className={`${IPOD_BTN_DARK} w-full py-2 text-[11.5px] font-bold`}
            >
              Press ● to Play Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
});

export default IpodCrossyRoad;
