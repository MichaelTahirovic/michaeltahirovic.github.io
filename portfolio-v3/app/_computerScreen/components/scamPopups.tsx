"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";

type ScamPopupKind =
  | "million-dollars"
  | "get-employed"
  | "download-ram"
  | "rare-fish"
  | "virus-alert"
  | "free-ipod"
  | "extended-warranty"
  | "popup-blocker"
  | "iq-test"
  | "nigerian-prince"
  | "secret-leak"
  | "free-games";

interface ScamPopupInstance {
  id: number;
  kind: ScamPopupKind;
  leftPct: number;
  topPct: number;
  zIndex: number;
}

interface MoneyDropSpec {
  id: number;
  leftPct: number;
  symbol: string;
  delaySec: number;
  durSec: number;
  driftPx: number;
  spinDeg: number;
  sizePx: number;
}

const ALL_POPUP_KINDS: readonly ScamPopupKind[] = [
  "million-dollars",
  "get-employed",
  "download-ram",
  "rare-fish",
  "virus-alert",
  "free-ipod",
  "extended-warranty",
  "popup-blocker",
  "iq-test",
  "nigerian-prince",
  "secret-leak",
  "free-games",
];

const SPAWN_INTERVAL_MS = 10_000;
const SPAWN_CHANCE = 0.25;
const MAX_CONCURRENT_POPUPS = 7;

const FISH_CATCHES: readonly string[] = [
  "ONE (1) SOGGY BOOT",
  "A HALF-EATEN MICHAEL BURGER",
  "A 2004 TAX RETURN",
  "A MAGIKARP (IT USED SPLASH)",
  "A FLOPPY DISK LABELED 'DO NOT OPEN'",
];

const VIRUS_SCAN_LINES: readonly string[] = [
  "Scanning crazydoggystyle.gif ... SUSPICIOUS",
  "Scanning system32/vibes.dll ... CORRUPTED",
  "Scanning michael_resume.pdf ... TOO FIRE 🔥",
  "Scanning coffee_spill_puddle.tmp ... DAMP",
];

const IPOD_TAUNTS: readonly string[] = [
  "TOO SLOW!!",
  "ALMOST HAD IT!!",
  "NICE TRY LOL",
];

const IPOD_DODGE_OFFSETS: readonly { x: number; y: number }[] = [
  { x: 52, y: -34 },
  { x: -56, y: -22 },
  { x: 48, y: 12 },
];

const MONEY_DROPS: readonly MoneyDropSpec[] = [
  { id: 0, leftPct: 4, symbol: "💸", delaySec: 0.0, durSec: 2.2, driftPx: 22, spinDeg: 320, sizePx: 26 },
  { id: 1, leftPct: 11, symbol: "$", delaySec: 0.25, durSec: 2.1, driftPx: -18, spinDeg: -280, sizePx: 28 },
  { id: 2, leftPct: 19, symbol: "💵", delaySec: 0.1, durSec: 2.5, driftPx: 28, spinDeg: 410, sizePx: 24 },
  { id: 3, leftPct: 26, symbol: "$", delaySec: 0.4, durSec: 1.9, driftPx: -12, spinDeg: 260, sizePx: 30 },
  { id: 4, leftPct: 33, symbol: "💸", delaySec: 0.15, durSec: 2.3, driftPx: 16, spinDeg: -360, sizePx: 26 },
  { id: 5, leftPct: 41, symbol: "🤑", delaySec: 0.35, durSec: 2.4, driftPx: -24, spinDeg: 300, sizePx: 22 },
  { id: 6, leftPct: 48, symbol: "$", delaySec: 0.05, durSec: 2.0, driftPx: 14, spinDeg: 420, sizePx: 28 },
  { id: 7, leftPct: 55, symbol: "💵", delaySec: 0.3, durSec: 2.35, driftPx: -20, spinDeg: -310, sizePx: 25 },
  { id: 8, leftPct: 62, symbol: "💸", delaySec: 0.2, durSec: 2.15, driftPx: 26, spinDeg: 350, sizePx: 27 },
  { id: 9, leftPct: 70, symbol: "$", delaySec: 0.45, durSec: 2.05, driftPx: -16, spinDeg: -290, sizePx: 29 },
  { id: 10, leftPct: 78, symbol: "💵", delaySec: 0.08, durSec: 2.45, driftPx: 20, spinDeg: 380, sizePx: 24 },
  { id: 11, leftPct: 86, symbol: "💸", delaySec: 0.32, durSec: 2.25, driftPx: -26, spinDeg: -340, sizePx: 26 },
  { id: 12, leftPct: 92, symbol: "$", delaySec: 0.18, durSec: 2.1, driftPx: 12, spinDeg: 270, sizePx: 28 },
  { id: 13, leftPct: 15, symbol: "💰", delaySec: 0.55, durSec: 2.2, driftPx: 18, spinDeg: 240, sizePx: 23 },
  { id: 14, leftPct: 38, symbol: "💸", delaySec: 0.5, durSec: 2.1, driftPx: -22, spinDeg: -390, sizePx: 26 },
  { id: 15, leftPct: 59, symbol: "$", delaySec: 0.6, durSec: 2.0, driftPx: 15, spinDeg: 310, sizePx: 28 },
  { id: 16, leftPct: 74, symbol: "💵", delaySec: 0.52, durSec: 2.15, driftPx: -18, spinDeg: -260, sizePx: 25 },
  { id: 17, leftPct: 89, symbol: "💸", delaySec: 0.48, durSec: 2.25, driftPx: -14, spinDeg: 340, sizePx: 26 },
];

const IQ_VERDICTS: Record<"4" | "22" | "Fish", { score: string; text: string }> = {
  "4": {
    score: "IQ: 400 — CERTIFIED GENIUS",
    text: "Incredible math skills. NASA is currently ringing your landline.",
  },
  "22": {
    score: "JAVASCRIPT DEVELOPER",
    text: "'2' + '2' === '22'. Yeah ok buddy we get it you've made a website before.",
  },
  Fish: {
    score: "IQ: 999 — GALAXY BRAIN",
    text: "Give a man a fish and he'll eat for a day. Teach a man to fish and he will swim away.",
  },
};

const POPUP_META: Record<
  ScamPopupKind,
  { windowTitle: string; titleBarClass: string }
> = {
  "million-dollars": {
    windowTitle: "WINNER_ALERT.EXE",
    titleBarClass: "bg-gradient-to-r from-[#990000] via-[#ff00aa] to-[#b45309]",
  },
  "get-employed": {
    windowTitle: "INSTANT_CAREER_PRO.EXE",
    titleBarClass: "bg-gradient-to-r from-[#065f46] via-[#16a34a] to-[#ca8a04]",
  },
  "download-ram": {
    windowTitle: "TURBO_RAM_BOOSTER_98.EXE",
    titleBarClass: "bg-gradient-to-r from-[#000080] via-[#0284c7] to-[#06b6d4]",
  },
  "rare-fish": {
    windowTitle: "BASS_RADAR_2004.EXE",
    titleBarClass: "bg-gradient-to-r from-[#1e3a8a] via-[#0f766e] to-[#2563eb]",
  },
  "virus-alert": {
    windowTitle: "MTOS_DEFENDER_PRO_FREE.EXE",
    titleBarClass: "bg-gradient-to-r from-[#7f1d1d] via-[#dc2626] to-[#111827]",
  },
  "free-ipod": {
    windowTitle: "FREE_IPOD_SURVEY_2004.EXE",
    titleBarClass: "bg-gradient-to-r from-[#581c87] via-[#9333ea] to-[#ec4899]",
  },
  "extended-warranty": {
    windowTitle: "URGENT_VOICEMAIL_99.EXE",
    titleBarClass: "bg-gradient-to-r from-[#c2410c] via-[#ea580c] to-[#991b1b]",
  },
  "popup-blocker": {
    windowTitle: "SUPER_POPUP_STOPPER.EXE",
    titleBarClass: "bg-gradient-to-r from-[#000080] via-[#1d4ed8] to-[#b45309]",
  },
  "iq-test": {
    windowTitle: "GENIUS_CHECKER_PRO.EXE",
    titleBarClass: "bg-gradient-to-r from-[#6b21a8] via-[#9333ea] to-[#ca8a04]",
  },
  "nigerian-prince": {
    windowTitle: "ROYAL_TREASURY_MAIL.EXE",
    titleBarClass: "bg-gradient-to-r from-[#7f1d1d] via-[#b45309] to-[#ca8a04]",
  },
  "secret-leak": {
    windowTitle: "TOP_SECRET_LEAK_2004.EXE",
    titleBarClass: "bg-gradient-to-r from-[#991b1b] via-[#111827] to-[#b45309]",
  },
  "free-games": {
    windowTitle: "COOL_MATH_EXTREME.EXE",
    titleBarClass: "bg-gradient-to-r from-[#312e81] via-[#4f46e5] to-[#16a34a]",
  },
};

function ScamPopupCard({
  popup,
  containerRef,
  onFocus,
  onMove,
  onClose,
  onOpenTab,
  onTriggerMoneyRain,
  onTriggerRamBsod,
  onSpawnExtra,
  scheduleTimer,
}: {
  popup: ScamPopupInstance;
  containerRef: RefObject<HTMLDivElement | null>;
  onFocus: (id: number) => void;
  onMove: (id: number, leftPct: number, topPct: number) => void;
  onClose: (id: number) => void;
  onOpenTab: (tabId: string) => void;
  onTriggerMoneyRain: () => void;
  onTriggerRamBsod: () => void;
  onSpawnExtra: (count: number) => void;
  scheduleTimer: (fn: () => void, ms: number) => void;
}) {
  const [phase, setPhase] = useState<"idle" | "working" | "done">("idle");
  const [progress, setProgress] = useState(0);
  const [fishCatch, setFishCatch] = useState<string | null>(null);
  const [scanLineCount, setScanLineCount] = useState(0);
  const [dodgeCount, setDodgeCount] = useState(0);
  const [warrantyChoice, setWarrantyChoice] = useState<"renew" | "decline" | null>(null);
  const [iqAnswer, setIqAnswer] = useState<"4" | "22" | "Fish" | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const cardRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startLeftPct: number;
    startTopPct: number;
    containerW: number;
    containerH: number;
    maxLeftPct: number;
    maxTopPct: number;
  } | null>(null);

  const meta = POPUP_META[popup.kind];

  const handleTitlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    onFocus(popup.id);

    const containerRect = containerRef.current?.getBoundingClientRect();
    const cardRect = cardRef.current?.getBoundingClientRect();
    if (!containerRect || !cardRect || containerRect.width <= 0 || containerRect.height <= 0) {
      return;
    }

    const maxLeftPct = Math.max(0, 100 - (cardRect.width / containerRect.width) * 100);
    const maxTopPct = Math.max(0, 100 - (34 / containerRect.height) * 100);

    dragRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startLeftPct: popup.leftPct,
      startTopPct: popup.topPct,
      containerW: containerRect.width,
      containerH: containerRect.height,
      maxLeftPct,
      maxTopPct,
    };
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable
    }
  };

  const handleTitlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const dxPct = ((e.clientX - drag.startClientX) / drag.containerW) * 100;
    const dyPct = ((e.clientY - drag.startClientY) / drag.containerH) * 100;
    const nextLeft = Math.min(Math.max(0, drag.startLeftPct + dxPct), drag.maxLeftPct);
    const nextTop = Math.min(Math.max(0, drag.startTopPct + dyPct), drag.maxTopPct);
    onMove(popup.id, nextLeft, nextTop);
  };

  const handleTitlePointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    setIsDragging(false);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }
  };

  const handleClaimMillion = () => {
    if (phase !== "idle") return;
    setPhase("working");
    setProgress(12);
    scheduleTimer(() => setProgress(44), 240);
    scheduleTimer(() => setProgress(78), 560);
    scheduleTimer(() => setProgress(99), 860);
    scheduleTimer(() => {
      onTriggerMoneyRain();
      setPhase("done");
    }, 1120);
  };

  const handleGetEmployed = () => {
    if (phase !== "idle") return;
    setPhase("done");
    onOpenTab("tab-3");
  };

  const handleDownloadRam = () => {
    if (phase !== "idle") return;
    setPhase("working");
    setProgress(18);
    scheduleTimer(() => setProgress(52), 260);
    scheduleTimer(() => setProgress(86), 540);
    scheduleTimer(() => setProgress(100), 780);
    scheduleTimer(() => {
      onTriggerRamBsod();
      onClose(popup.id);
    }, 980);
  };

  const handleCatchFish = () => {
    const idx = Math.floor(Math.random() * FISH_CATCHES.length);
    setFishCatch(FISH_CATCHES[idx]);
    setPhase("done");
  };

  const handleScanViruses = () => {
    if (phase !== "idle") return;
    setPhase("working");
    setScanLineCount(1);
    scheduleTimer(() => setScanLineCount(2), 380);
    scheduleTimer(() => setScanLineCount(3), 760);
    scheduleTimer(() => setScanLineCount(4), 1140);
    scheduleTimer(() => setPhase("done"), 1580);
  };

  const handleIpodAttempt = () => {
    if (phase !== "idle") return;
    if (dodgeCount < 3) {
      setDodgeCount((prev) => prev + 1);
      return;
    }
    setPhase("done");
    onOpenTab("tab-6");
  };

  const ipodOffset =
    dodgeCount > 0 && dodgeCount <= IPOD_DODGE_OFFSETS.length
      ? IPOD_DODGE_OFFSETS[dodgeCount - 1]
      : { x: 0, y: 0 };

  return (
    <div
      ref={cardRef}
      style={{
        left: `${popup.leftPct}%`,
        top: `${popup.topPct}%`,
        zIndex: popup.zIndex,
        fontFamily: '"Comic Sans MS", "Trebuchet MS", Tahoma, sans-serif',
      }}
      onMouseDown={(e) => {
        e.stopPropagation();
        onFocus(popup.id);
      }}
      onClick={(e) => e.stopPropagation()}
      className="scam-popup-pop pointer-events-auto absolute w-[clamp(220px,34%,320px)] win98-bevel bg-[#d4d0c8] text-black shadow-[4px_6px_0px_rgba(0,0,0,0.65)] overflow-hidden"
    >
      {/* Win98 Title Bar */}
      <div
        onPointerDown={handleTitlePointerDown}
        onPointerMove={handleTitlePointerMove}
        onPointerUp={handleTitlePointerEnd}
        onPointerCancel={handleTitlePointerEnd}
        className={`flex items-center justify-between gap-2 px-1.5 py-1 text-white text-[11px] font-bold select-none touch-none ${
          isDragging ? "cursor-grabbing" : "cursor-move"
        } ${meta.titleBarClass}`}
      >
        <span className="truncate drop-shadow-[1px_1px_0_#000]">
          ⚠ {meta.windowTitle}
        </span>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => onClose(popup.id)}
          aria-label={`Close ${meta.windowTitle}`}
          className="win98-bevel bg-[#d4d0c8] hover:bg-[#e5534b] hover:text-white text-black w-4 h-4 flex items-center justify-center text-[10px] font-black leading-none cursor-pointer shrink-0"
        >
          X
        </button>
      </div>

      {/* Popup Body */}
      <div className="p-2.5 space-y-2 text-center">
        {popup.kind === "million-dollars" && (
          <>
            {phase !== "done" ? (
              <div className="border-2 border-dashed border-yellow-300 bg-gradient-to-br from-red-600 via-fuchsia-600 to-red-700 p-2 space-y-1.5">
                <p className="text-[10px] font-black uppercase px-1.5 py-0.5 inline-block border border-black animate-spam-flash">
                  ★ 1,000,000TH VISITOR ★
                </p>
                <h3
                  className="text-sm font-black uppercase leading-tight text-yellow-300 drop-shadow-[1px_1px_0_#000]"
                  style={{ fontFamily: 'Impact, "Arial Black", sans-serif' }}
                >
                  YOU JUST WON $1 MILLION DOLLARS!!!!
                </h3>
                {phase === "working" ? (
                  <div className="space-y-1 pt-1">
                    <div className="win98-inset bg-white h-4 p-[2px]">
                      <div
                        className="h-full bg-[#000080] transition-all duration-200"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <p className="text-[10px] font-mono font-bold text-yellow-200">
                      Transferring cash... {progress}%
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleClaimMillion}
                    className="win98-bevel bg-yellow-300 hover:bg-lime-300 text-red-700 font-black text-[11px] px-2.5 py-1 uppercase cursor-pointer"
                  >
                    CLAIM $1,000,000 NOW!!
                  </button>
                )}
              </div>
            ) : (
              <div className="win98-inset bg-white p-2 space-y-1.5">
                <p className="text-[11px] font-black text-red-700">
                  ERROR 402: BANK ACCOUNT TOO EMPTY
                </p>
                <p className="text-[10px] leading-snug text-zinc-800">
                  To claim <strong>$1,000,000.00</strong>, please pay a small
                  processing fee of <strong>$1,000,001.00</strong>. (Net gain:{" "}
                  <strong>-$1.00</strong>)
                </p>
                <button
                  type="button"
                  onClick={() => onClose(popup.id)}
                  className="win98-bevel bg-[#d4d0c8] hover:bg-[#e5e2da] px-3 py-0.5 text-[10px] font-bold cursor-pointer"
                >
                  Dang it
                </button>
              </div>
            )}
          </>
        )}

        {popup.kind === "get-employed" && (
          <>
            {phase !== "done" ? (
              <div className="border-2 border-dashed border-yellow-200 bg-gradient-to-br from-emerald-700 to-green-600 p-2 space-y-1.5 text-white">
                <h3
                  className="text-base font-black uppercase text-yellow-300 drop-shadow-[1px_1px_0_#000]"
                  style={{ fontFamily: 'Impact, "Arial Black", sans-serif' }}
                >
                  GET EMPLOYED NOW!
                </h3>
                <p className="text-[10px] font-bold leading-snug">
                  Skip 14 rounds of LeetCode!! Recruiters HATE this one weird
                  trick!!
                </p>
                <button
                  type="button"
                  onClick={handleGetEmployed}
                  className="win98-bevel bg-yellow-300 hover:bg-lime-300 text-black font-black text-[11px] px-2.5 py-1 uppercase cursor-pointer"
                >
                  YES, HIRE ME!!
                </button>
              </div>
            ) : (
              <div className="win98-inset bg-white p-2 space-y-1.5">
                <p className="text-[11px] font-black text-emerald-700">
                  INSTANT OFFER LETTER!
                </p>
                <p className="text-[10px] leading-snug text-zinc-800">
                  You&apos;ve been hired as{" "}
                  <strong>UNPAID INTERN TO MICHAEL TAHIROVIC</strong> — $0/yr +
                  unlimited high-fives. Opened his Employment tab so you can
                  take notes.
                </p>
                <button
                  type="button"
                  onClick={() => onClose(popup.id)}
                  className="win98-bevel bg-[#d4d0c8] hover:bg-[#e5e2da] px-3 py-0.5 text-[10px] font-bold cursor-pointer"
                >
                  Accept $0/yr
                </button>
              </div>
            )}
          </>
        )}

        {popup.kind === "download-ram" && (
          <div className="border-2 border-cyan-300 bg-gradient-to-br from-blue-950 via-blue-800 to-cyan-700 p-2 space-y-1.5 text-white">
            <h3
              className="text-sm font-black uppercase text-cyan-200 drop-shadow-[1px_1px_0_#000]"
              style={{ fontFamily: 'Impact, "Arial Black", sans-serif' }}
            >
              FREE 64GB RAM DOWNLOAD!!
            </h3>
            <p className="text-[10px] leading-snug">
              Double your Pentium III speed in 3 seconds! 100% Virus-Free (trust
              me bro)
            </p>
            {phase === "working" ? (
              <div className="space-y-1 pt-1">
                <div className="win98-inset bg-white h-4 p-[2px]">
                  <div
                    className="h-full bg-cyan-500 transition-all duration-200"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="text-[10px] font-mono text-cyan-200">
                  Downloading RAM sticks... {progress}%
                </p>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleDownloadRam}
                className="win98-bevel bg-cyan-300 hover:bg-white text-blue-950 font-black text-[11px] px-2.5 py-1 uppercase cursor-pointer"
              >
                DOWNLOAD RAM NOW
              </button>
            )}
          </div>
        )}

        {popup.kind === "rare-fish" && (
          <div className="border-2 border-dashed border-cyan-200 bg-gradient-to-br from-blue-900 to-teal-700 p-2 space-y-1.5 text-white">
            <h3
              className="text-sm font-black uppercase text-yellow-200 drop-shadow-[1px_1px_0_#000]"
              style={{ fontFamily: 'Impact, "Arial Black", sans-serif' }}
            >
              RARE FISH IN YOUR AREA!!
            </h3>
            {phase !== "done" ? (
              <>
                <p className="text-[10px] leading-snug">
                  3 Legendary Shiny Bass are <strong>1.2 miles away!!</strong>
                </p>
                <button
                  type="button"
                  onClick={handleCatchFish}
                  className="win98-bevel bg-yellow-300 hover:bg-lime-300 text-blue-950 font-black text-[11px] px-2.5 py-1 uppercase cursor-pointer"
                >
                  MEET FISH NOW 🎣
                </button>
              </>
            ) : (
              <div className="win98-inset bg-white text-black p-2 space-y-1.5">
                <p className="text-[10px] font-bold text-teal-800">
                  YOU REELED IN:
                </p>
                <p className="text-[11px] font-black text-blue-950">
                  {fishCatch}
                </p>
                <button
                  type="button"
                  onClick={handleCatchFish}
                  className="win98-bevel bg-[#d4d0c8] hover:bg-[#e5e2da] px-2.5 py-0.5 text-[10px] font-bold cursor-pointer"
                >
                  Cast Again! 🎣
                </button>
              </div>
            )}
          </div>
        )}

        {popup.kind === "virus-alert" && (
          <div className="border-2 border-yellow-300 bg-zinc-950 p-2 space-y-1.5 text-white">
            <h3
              className="text-sm font-black uppercase px-1 py-0.5 animate-spam-flash"
              style={{ fontFamily: 'Impact, "Arial Black", sans-serif' }}
            >
              WARNING!! 47 VIRUSES DETECTED!!
            </h3>
            {phase === "idle" && (
              <>
                <p className="text-[10px] text-red-300 leading-snug">
                  Your floppy drive is currently on fire!!
                </p>
                <button
                  type="button"
                  onClick={handleScanViruses}
                  className="win98-bevel bg-red-600 hover:bg-red-500 text-white font-black text-[11px] px-2.5 py-1 uppercase cursor-pointer"
                >
                  SCAN &amp; CLEAN NOW!!
                </button>
              </>
            )}
            {phase !== "idle" && (
              <div className="win98-inset bg-black text-left p-1.5 font-mono text-[9px] text-lime-400 space-y-0.5 min-h-[58px]">
                {VIRUS_SCAN_LINES.slice(0, scanLineCount).map((line) => (
                  <p key={line}>{line}</p>
                ))}
                {phase === "done" && (
                  <p className="text-yellow-300 font-bold pt-1">
                    0 VIRUSES FOUND — Turns out the only virus was this popup.
                    Sorry for yelling.
                  </p>
                )}
              </div>
            )}
            {phase === "done" && (
              <button
                type="button"
                onClick={() => onClose(popup.id)}
                className="win98-bevel bg-[#d4d0c8] text-black hover:bg-[#e5e2da] px-3 py-0.5 text-[10px] font-bold cursor-pointer"
              >
                Apology Accepted
              </button>
            )}
          </div>
        )}

        {popup.kind === "free-ipod" && (
          <div className="border-2 border-dashed border-pink-200 bg-gradient-to-br from-purple-700 via-fuchsia-600 to-pink-600 p-2 space-y-1.5 text-white">
            <h3
              className="text-sm font-black uppercase text-yellow-200 drop-shadow-[1px_1px_0_#000]"
              style={{ fontFamily: 'Impact, "Arial Black", sans-serif' }}
            >
              CONGRATS!! FREE iPOD MINI!!
            </h3>
            {phase !== "done" ? (
              <div className="space-y-1.5">
                <p className="text-[10px] font-bold leading-snug min-h-[16px]">
                  {dodgeCount === 0
                    ? "Just click the button to claim your shiny silver iPod!!"
                    : IPOD_TAUNTS[dodgeCount - 1]}
                </p>
                <div className="relative h-14 flex items-center justify-center">
                  <button
                    type="button"
                    onMouseEnter={() => {
                      if (dodgeCount < 3) {
                        setDodgeCount((prev) => prev + 1);
                      }
                    }}
                    onClick={handleIpodAttempt}
                    style={{
                      transform: `translate(${ipodOffset.x}px, ${ipodOffset.y}px)`,
                    }}
                    className="win98-bevel bg-white hover:bg-yellow-200 text-purple-900 font-black text-[10px] px-2.5 py-1 uppercase transition-transform duration-150 cursor-pointer"
                  >
                    CLAIM FREE iPOD!!
                  </button>
                </div>
              </div>
            ) : (
              <div className="win98-inset bg-white text-black p-2 space-y-1.5">
                <p className="text-[10px] leading-snug">
                  Okay fine, you win! We&apos;re out of iPods so we opened the{" "}
                  <strong>Record Player</strong> instead 🎵
                </p>
                <button
                  type="button"
                  onClick={() => onClose(popup.id)}
                  className="win98-bevel bg-[#d4d0c8] hover:bg-[#e5e2da] px-3 py-0.5 text-[10px] font-bold cursor-pointer"
                >
                  Nice
                </button>
              </div>
            )}
          </div>
        )}

        {popup.kind === "extended-warranty" && (
          <div className="border-2 border-dashed border-yellow-300 bg-gradient-to-br from-orange-700 via-red-700 to-orange-800 p-2 space-y-1.5 text-white">
            {phase !== "done" ? (
              <>
                <h3
                  className="text-[13px] font-black uppercase leading-tight text-yellow-300 drop-shadow-[1px_1px_0_#000]"
                  style={{ fontFamily: 'Impact, "Arial Black", sans-serif' }}
                >
                  WE&apos;VE BEEN TRYING TO REACH YOU ABOUT YOUR 1998 HONDA CIVIC&apos;S EXTENDED WARRANTY!!
                </h3>
                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setWarrantyChoice("renew");
                      setPhase("done");
                    }}
                    className="win98-bevel bg-yellow-300 hover:bg-lime-300 text-red-900 font-black text-[10px] px-2 py-1 uppercase cursor-pointer"
                  >
                    RENEW WARRANTY NOW!!
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWarrantyChoice("decline");
                      setPhase("done");
                    }}
                    className="win98-bevel bg-[#d4d0c8] hover:bg-white text-black font-bold text-[10px] px-2 py-1 cursor-pointer"
                  >
                    Decline
                  </button>
                </div>
              </>
            ) : (
              <div className="win98-inset bg-white text-black p-2 space-y-1.5">
                {warrantyChoice === "renew" ? (
                  <>
                    <p className="text-[11px] font-black text-orange-700">
                      COVERAGE CONFIRMED!!
                    </p>
                    <p className="text-[10px] leading-snug text-zinc-800">
                      Your shopping cart, left shoe, and CRT monitor are now
                      insured for <strong>48 seconds</strong>. Monthly premium:{" "}
                      <strong>$3 billion dollars</strong>.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-[11px] font-black text-red-700">
                      DECLINE REJECTED
                    </p>
                    <p className="text-[10px] leading-snug text-zinc-800">
                      Nice try. We just signed you up for{" "}
                      <strong>4 more voicemails</strong>.
                    </p>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => onClose(popup.id)}
                  className="win98-bevel bg-[#d4d0c8] hover:bg-[#e5e2da] px-3 py-0.5 text-[10px] font-bold cursor-pointer"
                >
                  Great
                </button>
              </div>
            )}
          </div>
        )}

        {popup.kind === "popup-blocker" && (
          <div className="border-2 border-yellow-300 bg-gradient-to-br from-blue-950 via-blue-800 to-amber-700 p-2 space-y-1.5 text-white">
            <h3
              className="text-sm font-black uppercase text-yellow-300 drop-shadow-[1px_1px_0_#000]"
              style={{ fontFamily: 'Impact, "Arial Black", sans-serif' }}
            >
              TIRED OF ANNOYING POPUPS?!
            </h3>
            {phase !== "done" ? (
              <>
                <p className="text-[10px] leading-snug">
                  One click permanently deletes every popup forever!! (100%
                  guaranteed*)
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onSpawnExtra(2);
                    setPhase("done");
                  }}
                  className="win98-bevel bg-yellow-300 hover:bg-lime-300 text-blue-950 font-black text-[11px] px-2.5 py-1 uppercase cursor-pointer"
                >
                  BLOCK ALL POPUPS!!
                </button>
              </>
            ) : (
              <div className="win98-inset bg-white text-black p-2 space-y-1.5">
                <p className="text-[11px] font-black text-blue-900">
                  SUCCESS!!
                </p>
                <p className="text-[10px] leading-snug text-zinc-800">
                  Blocked <strong>0 popups</strong> and downloaded{" "}
                  <strong>2 bonus popups</strong> instead. You&apos;re welcome!!
                  🎉
                </p>
                <button
                  type="button"
                  onClick={() => onClose(popup.id)}
                  className="win98-bevel bg-[#d4d0c8] hover:bg-[#e5e2da] px-3 py-0.5 text-[10px] font-bold cursor-pointer"
                >
                  Oh no
                </button>
              </div>
            )}
          </div>
        )}

        {popup.kind === "iq-test" && (
          <div className="border-2 border-dashed border-yellow-300 bg-gradient-to-br from-purple-900 via-fuchsia-800 to-amber-600 p-2 space-y-1.5 text-white">
            <h3
              className="text-sm font-black uppercase text-yellow-200 drop-shadow-[1px_1px_0_#000]"
              style={{ fontFamily: 'Impact, "Arial Black", sans-serif' }}
            >
              ONLY 1% OF PEOPLE PASS THIS!!
            </h3>
            {phase !== "done" ? (
              <>
                <p className="text-xs font-extrabold">What is 2 + 2?</p>
                <div className="flex items-center justify-center gap-1.5 pt-0.5">
                  {(["4", "22", "Fish"] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => {
                        setIqAnswer(option);
                        setPhase("done");
                      }}
                      className="win98-bevel bg-white hover:bg-yellow-200 text-purple-950 font-black text-[11px] px-3 py-1 cursor-pointer"
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="win98-inset bg-white text-black p-2 space-y-1.5">
                <p className="text-[11px] font-black text-purple-800">
                  {iqAnswer ? IQ_VERDICTS[iqAnswer].score : ""}
                </p>
                <p className="text-[10px] leading-snug text-zinc-800">
                  {iqAnswer ? IQ_VERDICTS[iqAnswer].text : ""}
                </p>
                <button
                  type="button"
                  onClick={() => onClose(popup.id)}
                  className="win98-bevel bg-[#d4d0c8] hover:bg-[#e5e2da] px-3 py-0.5 text-[10px] font-bold cursor-pointer"
                >
                  Frame This
                </button>
              </div>
            )}
          </div>
        )}

        {popup.kind === "nigerian-prince" && (
          <div className="border-2 border-yellow-300 bg-gradient-to-br from-red-950 via-red-800 to-amber-700 p-2 space-y-1.5 text-white">
            <h3
              className="text-sm font-black uppercase text-yellow-300 drop-shadow-[1px_1px_0_#000]"
              style={{ fontFamily: 'Impact, "Arial Black", sans-serif' }}
            >
              URGENT ROYAL WIRE TRANSFER!!
            </h3>
            {phase !== "done" ? (
              <>
                <p className="text-[10px] leading-snug">
                  Dearest Friend, I am <strong>Prince Michael IV</strong> of the
                  Bosnian Kingdom. I wish to wire <strong>$42,000,000</strong> in
                  Bitcoin directly to your floppy disk!!
                </p>
                <button
                  type="button"
                  onClick={() => setPhase("done")}
                  className="win98-bevel bg-yellow-300 hover:bg-lime-300 text-red-950 font-black text-[11px] px-2.5 py-1 uppercase cursor-pointer"
                >
                  SEND ROYAL HELP!!
                </button>
              </>
            ) : (
              <div className="win98-inset bg-[#fffbeb] text-black p-2 space-y-1.5 border-2 border-amber-500">
                <p className="text-[10px] font-black uppercase tracking-wide text-amber-800">
                  ♛ Official Royal Certificate ♛
                </p>
                <p className="text-[10px] leading-snug text-zinc-800">
                  Thank you, noble citizen! Your reward of{" "}
                  <strong>42,000,000 Monopoly Dollars</strong> will arrive via
                  carrier pigeon in <strong>6–8 business decades</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => onClose(popup.id)}
                  className="win98-bevel bg-[#d4d0c8] hover:bg-[#e5e2da] px-3 py-0.5 text-[10px] font-bold cursor-pointer"
                >
                  Godspeed Pigeon
                </button>
              </div>
            )}
          </div>
        )}

        {popup.kind === "secret-leak" && (
          <div className="border-2 border-dashed border-yellow-300 bg-gradient-to-br from-zinc-950 via-red-950 to-zinc-900 p-2 space-y-1.5 text-white">
            {phase !== "done" ? (
              <>
                <p className="text-[10px] font-black uppercase px-1.5 py-0.5 inline-block border border-black animate-spam-flash">
                  ★ CLASSIFIED LEAK ★
                </p>
                <h3
                  className="text-sm font-black uppercase leading-tight text-yellow-300 drop-shadow-[1px_1px_0_#000]"
                  style={{ fontFamily: 'Impact, "Arial Black", sans-serif' }}
                >
                  LEAKED: MICHAEL&apos;S REAL BROWSER HISTORY!!
                </h3>
                <p className="text-[10px] text-red-200 leading-snug">
                  100% UNFILTERED!! VIEW BEFORE IT GETS DELETED!!
                </p>
                <a
                  href="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setPhase("done")}
                  className="inline-block win98-bevel bg-yellow-300 hover:bg-lime-300 text-red-900 font-black text-[11px] px-2.5 py-1 uppercase cursor-pointer"
                >
                  VIEW LEAKED FILE NOW!!
                </a>
              </>
            ) : (
              <div className="win98-inset bg-white text-black p-2 space-y-1.5">
                <p className="text-[11px] font-black text-red-700">
                  Gotta give this one up!
                </p>
                <p className="text-[10px] leading-snug text-zinc-800">
                  You fell for the oldest tRick in the book.
                </p>
                <button
                  type="button"
                  onClick={() => onClose(popup.id)}
                  className="win98-bevel bg-[#d4d0c8] hover:bg-[#e5e2da] px-3 py-0.5 text-[10px] font-bold cursor-pointer"
                >
                  I deserved that
                </button>
              </div>
            )}
          </div>
        )}

        {popup.kind === "free-games" && (
          <div className="border-2 border-dashed border-lime-300 bg-gradient-to-br from-indigo-900 via-violet-800 to-emerald-700 p-2 space-y-1.5 text-white">
            <h3
              className="text-sm font-black uppercase text-lime-300 drop-shadow-[1px_1px_0_#000]"
              style={{ fontFamily: 'Impact, "Arial Black", sans-serif' }}
            >
              PLAY 10,000 FREE FLASH GAMES!!
            </h3>
            {phase !== "done" ? (
              <>
                <p className="text-[10px] leading-snug">
                  Secret unblocked games vault!! Teachers HATE this website!!
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onOpenTab("tab-10");
                    setPhase("done");
                  }}
                  className="win98-bevel bg-lime-300 hover:bg-yellow-200 text-indigo-950 font-black text-[11px] px-2.5 py-1 uppercase cursor-pointer"
                >
                  ENTER GAME VAULT!!
                </button>
              </>
            ) : (
              <div className="win98-inset bg-white text-black p-2 space-y-1.5">
                <p className="text-[10px] leading-snug text-zinc-800">
                  Actually there&apos;s only <strong>3 games</strong> in there right
                  now, go play them anyway!!
                </p>
                <button
                  type="button"
                  onClick={() => onClose(popup.id)}
                  className="win98-bevel bg-[#d4d0c8] hover:bg-[#e5e2da] px-3 py-0.5 text-[10px] font-bold cursor-pointer"
                >
                  Yeehaw
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ScamPopups({
  isActive,
  isPaused = false,
  onOpenTab,
  allocateNextZ,
  overlayPortalTarget,
}: {
  isActive: boolean;
  isPaused?: boolean;
  onOpenTab: (tabId: string) => void;
  allocateNextZ?: () => number;
  overlayPortalTarget?: HTMLElement | null;
}) {
  const [popups, setPopups] = useState<ScamPopupInstance[]>([]);
  const [showMoneyRain, setShowMoneyRain] = useState(false);
  const [showRamBsod, setShowRamBsod] = useState(false);
  const nextIdRef = useRef(1);
  const topZRef = useRef(8010);
  const timersRef = useRef<number[]>([]);
  const overlayRef = useRef<HTMLDivElement>(null);

  const getNextZ = useCallback(() => {
    if (allocateNextZ) return allocateNextZ();
    return topZRef.current++;
  }, [allocateNextZ]);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  // Roll a random chance every 10 seconds to spawn a random scam popup
  useEffect(() => {
    if (!isActive || isPaused) return;

    const intervalId = window.setInterval(() => {
      if (Math.random() >= SPAWN_CHANCE) return;

      setPopups((prev) => {
        if (prev.length >= MAX_CONCURRENT_POPUPS) return prev;
        const openKinds = new Set(prev.map((p) => p.kind));
        const available = ALL_POPUP_KINDS.filter((kind) => !openKinds.has(kind));
        const pool = available.length > 0 ? available : ALL_POPUP_KINDS;
        const kind = pool[Math.floor(Math.random() * pool.length)];
        const leftPct = Math.round(5 + Math.random() * 47);
        const topPct = Math.round(5 + Math.random() * 33);
        const id = nextIdRef.current++;
        const zIndex = getNextZ();
        return [...prev, { id, kind, leftPct, topPct, zIndex }];
      });
    }, SPAWN_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, [isActive, isPaused, getNextZ]);

  // Dismiss joke BSOD on Escape
  useEffect(() => {
    if (!showRamBsod) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowRamBsod(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showRamBsod]);

  const bringPopupToFront = useCallback(
    (id: number) => {
      const nextZ = getNextZ();
      setPopups((prev) =>
        prev.map((p) => (p.id === id ? { ...p, zIndex: nextZ } : p))
      );
    },
    [getNextZ]
  );

  const movePopup = useCallback(
    (id: number, leftPct: number, topPct: number) => {
      setPopups((prev) =>
        prev.map((p) => (p.id === id ? { ...p, leftPct, topPct } : p))
      );
    },
    []
  );

  const closePopup = useCallback((id: number) => {
    setPopups((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const triggerMoneyRain = useCallback(() => {
    setShowMoneyRain(true);
    scheduleTimer(() => setShowMoneyRain(false), 2800);
  }, [scheduleTimer]);

  const triggerRamBsod = useCallback(() => {
    setShowRamBsod(true);
    scheduleTimer(() => setShowRamBsod(false), 6000);
  }, [scheduleTimer]);

  const spawnExtraPopups = useCallback(
    (count: number) => {
      setPopups((prev) => {
        const slotsLeft = MAX_CONCURRENT_POPUPS - prev.length;
        const toSpawn = Math.min(count, slotsLeft);
        if (toSpawn <= 0) return prev;

        const next = [...prev];
        for (let i = 0; i < toSpawn; i++) {
          const openKinds = new Set(next.map((p) => p.kind));
          const available = ALL_POPUP_KINDS.filter((kind) => !openKinds.has(kind));
          const pool = available.length > 0 ? available : ALL_POPUP_KINDS;
          const kind = pool[Math.floor(Math.random() * pool.length)];
          const leftPct = Math.round(5 + Math.random() * 47);
          const topPct = Math.round(5 + Math.random() * 33);
          const id = nextIdRef.current++;
          const zIndex = getNextZ();
          next.push({ id, kind, leftPct, topPct, zIndex });
        }
        return next;
      });
    },
    [getNextZ]
  );

  if (!isActive || isPaused) return null;

  const fullscreenEffects = (
    <>
      {/* Money Rain Celebration Overlay */}
      {showMoneyRain && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[8200] overflow-hidden select-none"
        >
          {MONEY_DROPS.map((drop) => (
            <span
              key={drop.id}
              style={
                {
                  left: `${drop.leftPct}%`,
                  fontSize: `${drop.sizePx}px`,
                  "--money-delay": `${drop.delaySec}s`,
                  "--money-dur": `${drop.durSec}s`,
                  "--money-drift": `${drop.driftPx}px`,
                  "--money-spin": `${drop.spinDeg}deg`,
                } as React.CSSProperties
              }
              className="scam-money-fall absolute -top-8 font-black text-lime-400 drop-shadow-[1px_2px_0_#000]"
            >
              {drop.symbol}
            </span>
          ))}
        </div>
      )}

      {/* Comedic MTOS Blue Screen of Death Overlay */}
      {showRamBsod && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-label="Fake RAM Download Blue Screen"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => setShowRamBsod(false)}
          className="absolute inset-0 z-[8600] bg-[#0033aa] text-white p-[8%] flex flex-col justify-center gap-4 font-mono cursor-pointer select-none"
        >
          <span className="text-[clamp(2.5rem,7vw,5rem)] leading-none">:(</span>
          <p className="text-[clamp(0.95rem,2vw,1.35rem)] font-bold leading-snug max-w-2xl">
            STOP CODE: DOWNLOADED_TOO_MUCH_RAM
          </p>
          <p className="text-[clamp(0.8rem,1.4vw,1rem)] text-blue-100 leading-relaxed max-w-xl">
            Just kidding! You cannot download physical RAM. Click anywhere or
            press Esc to reboot your dignity.
          </p>
          <span className="text-xs text-blue-200/80 pt-2">
            100% complete (no actual files were harmed)
          </span>
        </div>
      )}
    </>
  );

  return (
    <>
      {/* Active Scam Popups Layer (no z-index so cards interleave directly with normal tabs) */}
      {popups.length > 0 && (
        <div
          ref={overlayRef}
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {popups.map((popup) => (
            <ScamPopupCard
              key={popup.id}
              popup={popup}
              containerRef={overlayRef}
              onFocus={bringPopupToFront}
              onMove={movePopup}
              onClose={closePopup}
              onOpenTab={onOpenTab}
              onTriggerMoneyRain={triggerMoneyRain}
              onTriggerRamBsod={triggerRamBsod}
              onSpawnExtra={spawnExtraPopups}
              scheduleTimer={scheduleTimer}
            />
          ))}
        </div>
      )}

      {overlayPortalTarget
        ? createPortal(fullscreenEffects, overlayPortalTarget)
        : fullscreenEffects}
    </>
  );
}
