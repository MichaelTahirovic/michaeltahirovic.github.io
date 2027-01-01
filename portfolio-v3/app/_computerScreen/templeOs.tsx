"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { useControls } from "react-zoom-pan-pinch";
import AboutMePage from "@/app/_computerScreen/tabs/aboutMe";
import ConsolePage from "@/app/_computerScreen/tabs/console";
import EducationPage from "@/app/_computerScreen/tabs/education";
import EmploymentPage from "@/app/_computerScreen/tabs/employment";
import FileExplorer, {
  RECYCLE_BIN_DIRECTORY,
  type FileExplorerDirectory,
  type FileExplorerFile,
  type FileExplorerNavCommand,
} from "@/app/_computerScreen/tabs/fileExplorer";
import GameEmbed, {
  ADAM_MODE_GAMES,
  OS_GAMES,
  STANDARD_OS_GAMES,
} from "@/app/_computerScreen/tabs/gameEmbed";
import NotesPage from "@/app/_computerScreen/tabs/notes";
import ProjectsPage from "@/app/_computerScreen/tabs/projects";
import RecordPlayerPage, { type Track } from "@/app/_computerScreen/tabs/recordPlayer";
import ReviewsPage from "@/app/_computerScreen/tabs/reviews";
import MichaelAiChat from "@/app/_computerScreen/tabs/michaelAiChat";
import TravelLogsPage from "@/app/_computerScreen/tabs/travelLogs";
import SocialEmbed, {
  type SocialPlatform,
} from "@/app/_computerScreen/tabs/socialEmbed";
import ScamPopups from "@/app/_computerScreen/components/scamPopups";
import {
  attachAudioToRetroSpeaker,
  detachAudioFromRetroSpeaker,
  resumeRetroSpeakerContext,
  setRetroSpeakerState,
} from "@/app/_computerScreen/utils/retroSpeakerAudio";

const BOOT_AUDIO_SRC =
  "/soundEffects/dragon-studio-angel-choir-463220.mp3";
const BOOT_AUDIO_VOLUME = 0.65;
const BOOT_FADE_OUT_MS = 1400;

type TempleBootStage =
  | "init"
  | "logo-in"
  | "pull-apart"
  | "text-in"
  | "fading-out"
  | "done";

function getGradientMaskStyle(isVisible: boolean): CSSProperties {
  return {
    maskImage:
      "linear-gradient(to right, black 0%, black 40%, transparent 60%, transparent 100%)",
    WebkitMaskImage:
      "linear-gradient(to right, black 0%, black 40%, transparent 60%, transparent 100%)",
    maskSize: "250% 100%",
    WebkitMaskSize: "250% 100%",
    maskRepeat: "no-repeat",
    WebkitMaskRepeat: "no-repeat",
    maskPosition: isVisible ? "0% 0%" : "100% 0%",
    WebkitMaskPosition: isVisible ? "0% 0%" : "100% 0%",
    transition:
      "mask-position 1500ms cubic-bezier(0.22, 1, 0.36, 1), -webkit-mask-position 1500ms cubic-bezier(0.22, 1, 0.36, 1)",
  };
}

/** TempleOS boot screen that pulls the "M" and "T" in MTOS apart to reveal "Michael's Temple". */
export function TempleBootScreen({
  onBootActiveChange,
  hideGlobalCursor = true,
  isZoomedOut = false,
}: {
  onBootActiveChange?: (isBooting: boolean) => void;
  hideGlobalCursor?: boolean;
  isZoomedOut?: boolean;
}) {
  const [stage, setStage] = useState<TempleBootStage>("init");
  const isBootActive = stage !== "fading-out" && stage !== "done";
  const audioRef = useRef<HTMLAudioElement>(null);
  const fadeRafRef = useRef<number>(0);
  const stageRef = useRef<TempleBootStage>(stage);
  const isZoomedOutRef = useRef(isZoomedOut);
  const unlockCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    stageRef.current = stage;
    isZoomedOutRef.current = isZoomedOut;
  }, [stage, isZoomedOut]);

  useEffect(() => {
    onBootActiveChange?.(isBootActive);
    document.documentElement.classList.toggle(
      "os-custom-cursor",
      hideGlobalCursor && isBootActive
    );
    return () => {
      document.documentElement.classList.remove("os-custom-cursor");
    };
  }, [hideGlobalCursor, isBootActive, onBootActiveChange]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const removeUnlockListeners = () => {
      unlockCleanupRef.current?.();
      unlockCleanupRef.current = null;
    };

    const startBootAudio = () => {
      if (stageRef.current === "fading-out" || stageRef.current === "done")
        return;

      if (isZoomedOutRef.current) {
        attachAudioToRetroSpeaker(audio);
        setRetroSpeakerState({ enabled: true, audioActive: true });
      }
      resumeRetroSpeakerContext();

      void audio.play().catch(() => {
        if (unlockCleanupRef.current) return;
        const onUserGesture = () => {
          removeUnlockListeners();
          if (
            stageRef.current !== "fading-out" &&
            stageRef.current !== "done"
          ) {
            startBootAudio();
          }
        };
        window.addEventListener("pointerdown", onUserGesture, {
          capture: true,
          once: true,
        });
        window.addEventListener("keydown", onUserGesture, {
          capture: true,
          once: true,
        });
        unlockCleanupRef.current = () => {
          window.removeEventListener("pointerdown", onUserGesture, {
            capture: true,
          });
          window.removeEventListener("keydown", onUserGesture, {
            capture: true,
          });
        };
      });
    };

    try {
      audio.currentTime = 0;
    } catch {
      // Ignore if metadata not yet loaded
    }
    audio.volume = BOOT_AUDIO_VOLUME;
    startBootAudio();

    return () => {
      removeUnlockListeners();
      if (fadeRafRef.current) {
        window.cancelAnimationFrame(fadeRafRef.current);
        fadeRafRef.current = 0;
      }
      audio.pause();
      detachAudioFromRetroSpeaker(audio);
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || stage === "done") return;
    if (isZoomedOut) {
      attachAudioToRetroSpeaker(audio);
    }
    setRetroSpeakerState({
      enabled: isZoomedOut,
      audioActive: stage !== "fading-out",
    });
  }, [isZoomedOut, stage]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (stage === "fading-out") {
      unlockCleanupRef.current?.();
      unlockCleanupRef.current = null;
      if (audio.paused) return;
      if (fadeRafRef.current) {
        window.cancelAnimationFrame(fadeRafRef.current);
      }
      const startVol = audio.volume;
      const startTime = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / BOOT_FADE_OUT_MS);
        audio.volume = Math.min(1, Math.max(0, startVol * (1 - t)));
        if (t < 1) {
          fadeRafRef.current = window.requestAnimationFrame(step);
        } else {
          fadeRafRef.current = 0;
          audio.pause();
        }
      };
      fadeRafRef.current = window.requestAnimationFrame(step);
    } else if (stage === "done") {
      unlockCleanupRef.current?.();
      unlockCleanupRef.current = null;
      if (fadeRafRef.current) {
        window.cancelAnimationFrame(fadeRafRef.current);
        fadeRafRef.current = 0;
      }
      audio.pause();
      audio.volume = 0;
    }
  }, [stage]);

  useEffect(() => {
    const logoInTimer = window.setTimeout(() => setStage("logo-in"), 300);
    const pullApartTimer = window.setTimeout(() => setStage("pull-apart"), 1550);
    const textInTimer = window.setTimeout(() => setStage("text-in"), 2850);
    const fadeOutTimer = window.setTimeout(() => setStage("fading-out"), 4900);
    const unmountTimer = window.setTimeout(() => setStage("done"), 5650);

    return () => {
      window.clearTimeout(logoInTimer);
      window.clearTimeout(pullApartTimer);
      window.clearTimeout(textInTimer);
      window.clearTimeout(fadeOutTimer);
      window.clearTimeout(unmountTimer);
    };
  }, []);

  if (stage === "done") {
    return null;
  }

  const isLogoVisible = stage !== "init";
  const isPulledApart =
    stage === "pull-apart" || stage === "text-in" || stage === "fading-out";
  const isTextVisible = stage === "text-in" || stage === "fading-out";
  const isFadingOut = stage === "fading-out";
  const logoRevealStyle = getGradientMaskStyle(isLogoVisible);

  return (
    <>
      <audio ref={audioRef} src={BOOT_AUDIO_SRC} preload="auto" />
      <div
        aria-hidden={isFadingOut}
        className={`@container absolute inset-0 z-[10000] flex flex-col items-center justify-center bg-[#000055] font-mono transition-opacity duration-700 ease-in-out ${
          isFadingOut ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
      >
        {/* TempleOS boot header bar */}
        <div
          className={`absolute top-0 inset-x-0 h-7 bg-[#0000cc] border-b-2 border-[#55ffff] px-3 flex items-center justify-between text-[11px] font-bold tracking-wider select-none transition-opacity duration-500 ${
            isPulledApart ? "opacity-100" : "opacity-0"
          }`}
        >
          <span className="text-[#ffff55] truncate">
            MICHAEL&apos;S TEMPLE V5.4
          </span>
          <span className="text-[#55ffff] shrink-0 hidden @sm:inline">
            PUBLIC DOMAIN • RING-0
          </span>
        </div>

        <div className="flex flex-col items-center justify-center px-4 text-center max-w-full">
          {/* Pulled-apart mtosLogosTOS.svg stage */}
          <div
            style={{
              width: "clamp(270px, 84cqw, 780px)",
              aspectRatio: "2901.903 / 1080",
              ...(isPulledApart ? {} : logoRevealStyle),
            }}
            className="relative select-none -mb-2"
          >
            {/* OS (stationary bottom center) */}
            <img
              src="/media/templeos/mtosLogosTOS.svg"
              alt="OS"
              draggable={false}
              style={{
                clipPath: "inset(50.2% 38% 15% 38%)",
              }}
              className="absolute inset-0 w-full h-full pointer-events-none select-none"
            />

            {/* M (slides from compact MT left slot to final left slot) */}
            <img
              src="/media/templeos/mtosLogosTOS.svg"
              alt="M"
              draggable={false}
              style={{
                clipPath: "inset(6% 75.8% 52% 6%)",
                transform: isPulledApart
                  ? "translateX(0%)"
                  : "translateX(28.63%)",
                transition: "transform 1050ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
              className="absolute inset-0 w-full h-full pointer-events-none select-none"
            />

            {/* T (slides from compact MT right slot to final right slot; T-shaped polygon excludes s and e) */}
            <img
              src="/media/templeos/mtosLogosTOS.svg"
              alt="T"
              draggable={false}
              style={{
                clipPath:
                  "polygon(58.0% 6%, 70.0% 6%, 70.0% 20.5%, 66.0% 20.5%, 66.0% 48%, 61.5% 48%, 61.5% 20.5%, 58.0% 20.5%)",
                transform: isPulledApart
                  ? "translateX(0%)"
                  : "translateX(-5.45%)",
                transition: "transform 1050ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
              className="absolute inset-0 w-full h-full pointer-events-none select-none"
            />

            {/* ichael's (sweeps open between M and T) */}
            <img
              src="/media/templeos/mtosLogosTOS.svg"
              alt="ichael's"
              draggable={false}
              style={{
                clipPath: isPulledApart
                  ? "inset(21% 41% 52% 24.2%)"
                  : "inset(21% 41% 52% 58%)",
                opacity: isPulledApart ? 1 : 0,
                transition:
                  "clip-path 1050ms cubic-bezier(0.22, 1, 0.36, 1), opacity 750ms ease-out 150ms",
              }}
              className="absolute inset-0 w-full h-full pointer-events-none select-none"
            />

            {/* emple (sweeps open right of T, preserving p descender down to 51.4%) */}
            <img
              src="/media/templeos/mtosLogosTOS.svg"
              alt="emple"
              draggable={false}
              style={{
                clipPath: isPulledApart
                  ? "inset(21% 5% 46% 66%)"
                  : "inset(21% 34% 46% 66%)",
                opacity: isPulledApart ? 1 : 0,
                transition:
                  "clip-path 1050ms cubic-bezier(0.22, 1, 0.36, 1), opacity 750ms ease-out 150ms",
              }}
              className="absolute inset-0 w-full h-full pointer-events-none select-none"
            />
          </div>

          <div
            className="grid mt-3"
            style={{
              gridTemplateRows: isTextVisible ? "1fr" : "0fr",
              transition:
                "grid-template-rows 600ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <div className="overflow-hidden min-h-0">
              <p
                className={`py-1 px-2 text-xs @sm:text-sm @md:text-base font-bold tracking-[0.1em] uppercase text-[#ffff55] border-y border-[#55ffff] transition-opacity duration-700 ease-out ${
                  isTextVisible ? "opacity-100" : "opacity-0"
                }`}
              >
                Public Domain Operating System • 640×480 16-Color
              </p>
              <p
                className={`mt-2 text-[11px] @sm:text-xs @md:text-sm font-bold tracking-[0.06em] text-[#55ffff] transition-opacity duration-700 ease-out delay-150 ${
                  isTextVisible ? "opacity-100" : "opacity-0"
                }`}
              >
                Inspired by the mind of Terry A. Davis.
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/** Authentic minimalist TempleOS pixel cursor matching the reference screenshots. */
export function TempleCursor({
  variant,
}: {
  variant: "arrow" | "pointer";
}) {
  if (variant === "pointer") {
    return (
      <svg
        viewBox="0 0 28 28"
        className="w-full h-full [shape-rendering:crispEdges]"
        aria-hidden="true"
      >
        {/* Crisp arrow-plus-link cursor aligned to hotspot (11, 2) */}
        <line x1="11" y1="2" x2="21" y2="12" stroke="#0000cc" strokeWidth="2.5" />
        <polyline
          points="11,10 11,2 19,2"
          fill="none"
          stroke="#0000cc"
          strokeWidth="2.5"
        />
        <line x1="11" y1="2" x2="21" y2="12" stroke="#ffffff" strokeWidth="0.9" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 28 28"
      className="w-full h-full [shape-rendering:crispEdges]"
      aria-hidden="true"
    >
      {/* Minimalist black diagonal arrow aligned to hotspot (5, 0) */}
      <line x1="5" y1="0" x2="15" y2="10" stroke="#000000" strokeWidth="2" />
      <polyline
        points="5,8 5,0 13,0"
        fill="none"
        stroke="#000000"
        strokeWidth="2"
      />
    </svg>
  );
}

/* =========================== GOD WORD DATA =========================== */

const GOD_WORD_POOL: readonly string[] = [
  "bringing",
  "relied",
  "congratulation",
  "multiply",
  "garlands",
  "maketh",
  "arrows",
  "away",
  "descending",
  "permitted",
  "savour",
  "defective",
  "extracted",
  "doest",
  "decline",
  "thriven",
  "flash",
  "towardliness",
  "modulation",
  "esteem",
  "dissipation",
  "righteous",
  "compile",
  "kernel",
  "glory",
  "temple",
  "psalm",
  "wisdom",
  "harvest",
  "trumpet",
  "meadow",
  "lantern",
  "horizon",
  "covenant",
  "pixel",
  "cipher",
  "joyful",
  "morning",
  "rivers",
  "cedar",
  "graceful",
  "emerald",
  "beacon",
  "serpent",
  "chariot",
  "alabaster",
  "compass",
  "psalter",
  "jubilee",
  "shepherd",
  "thunder",
  "sapphire",
  "crystal",
  "vessel",
  "harmony",
  "prairie",
  "radiant",
  "sovereign",
  "oracle",
  "scribe",
  "michael",
  "burger",
  "sigma",
  "chi",
  "game",
];

const INITIAL_GOD_WORD =
  "bringing relied congratulation multiply garlands maketh arrows away descending permitted savour defective extracted doest decline thriven flash towardliness modulation esteem dissipation";

function generateGodWord(): string {
  const words: string[] = [];
  for (let i = 0; i < 18; i++) {
    words.push(GOD_WORD_POOL[Math.floor(Math.random() * GOD_WORD_POOL.length)]);
  }
  return words.join(" ");
}

/* =========================== DIRECTORY / APPS =========================== */

interface TempleDirectoryEntry {
  id: string;
  date: string;
  size: string;
  label: string;
  kind: "tab" | "social" | "route";
  target: string;
  color: string;
}

const TEMPLE_DIRECTORY_ENTRIES: readonly TempleDirectoryEntry[] = [
  { id: "d1", date: "12/28 18:35", size: "1839", label: "AboutMe.DD.Z", kind: "tab", target: "tab-1", color: "#cc0000" },
  { id: "d2", date: "12/28 18:30", size: "1788", label: "Projects.CPP.Z", kind: "tab", target: "tab-2", color: "#cc0000" },
  { id: "d3", date: "12/24 14:22", size: "1494", label: "Employment.DD.Z", kind: "tab", target: "tab-3", color: "#cc0000" },
  { id: "d4", date: "12/22 10:15", size: "1492", label: "Education.DD.Z", kind: "tab", target: "tab-4", color: "#cc0000" },
  { id: "d5", date: "12/19 09:41", size: "1490", label: "RecordPlayer.SND.Z", kind: "tab", target: "tab-6", color: "#cc0000" },
  { id: "d6", date: "12/16 11:54", size: "1488", label: "Notes.TXT.Z", kind: "tab", target: "tab-7", color: "#cc0000" },
  { id: "d7", date: "12/15 16:08", size: "1461", label: "Reviews.CPP.Z", kind: "tab", target: "tab-9", color: "#cc0000" },
  { id: "d8", date: "12/14 21:03", size: "1457", label: "Games/", kind: "tab", target: "tab-10", color: "#0000cc" },
  { id: "d9", date: "12/12 18:19", size: "1455", label: "RecycleBin/", kind: "tab", target: "tab-8", color: "#0000cc" },
  { id: "d10", date: "12/10 07:48", size: "1447", label: "Console.HC.Z", kind: "tab", target: "tab-5", color: "#cc0000" },
  { id: "d11", date: "12/08 12:30", size: "1445", label: "Professional.HTML", kind: "route", target: "/professional", color: "#0000cc" },
  { id: "d12", date: "12/04 03:01", size: "1443", label: "GitHub.NET.Z", kind: "social", target: "tab-github", color: "#cc0000" },
  { id: "d13", date: "12/02 18:34", size: "1441", label: "LinkedIn.NET.Z", kind: "social", target: "tab-linkedin", color: "#cc0000" },
  { id: "d14", date: "12/01 11:11", size: "1439", label: "Instagram.NET.Z", kind: "social", target: "tab-instagram", color: "#cc0000" },
  { id: "d15", date: "12/29 15:20", size: "1512", label: "TravelLogs.MAP.Z", kind: "tab", target: "tab-12", color: "#cc0000" },
];

const GAME_LABEL_COLORS = [
  "#008800",
  "#0000cc",
  "#cc00cc",
  "#cc0000",
  "#008888",
  "#aa5500",
];

const SOCIAL_TABS: readonly { id: string; platform: SocialPlatform }[] = [
  { id: "tab-instagram", platform: "instagram" },
  { id: "tab-linkedin", platform: "linkedin" },
  { id: "tab-github", platform: "github" },
];

const SHORT_TAB_NAMES: Record<string, string> = {
  "tab-1": "AboutMe.DD",
  "tab-2": "Projects.CPP",
  "tab-3": "Employment.DD",
  "tab-4": "Education.DD",
  "tab-5": "Adam.HC",
  "tab-6": "RecordPlayer.SND",
  "tab-7": "Notes.TXT",
  "tab-8": "RecycleBin/",
  "tab-9": "Reviews.CPP",
  "tab-10": "Games/",
  "tab-12": "TravelLogs.MAP",
  "tab-instagram": "Instagram",
  "tab-linkedin": "LinkedIn",
  "tab-github": "GitHub",
};

interface WindowBounds {
  leftPct: number;
  topPct: number;
  widthPct: number;
  heightPct: number;
}

const RECORD_PLAYER_TARGET_WIDTH_PX = 400;
const RECORD_PLAYER_COLLAPSED_MIN_W_PX = 310;
const RECORD_PLAYER_EXPANDED_MIN_W_PX = 365;
const RECORD_PLAYER_COLLAPSED_H_PX = 176;
const RECORD_PLAYER_EXPANDED_H_PX = 296;

function computeRecordPlayerBounds(
  workspaceEl: HTMLDivElement | null,
  collapsed: boolean,
  prevBounds?: WindowBounds,
  savedExpandedHeightPct?: number | null
): WindowBounds {
  const w = workspaceEl?.clientWidth || 1280;
  const h = workspaceEl?.clientHeight || 720;
  const minW = collapsed
    ? RECORD_PLAYER_COLLAPSED_MIN_W_PX
    : RECORD_PLAYER_EXPANDED_MIN_W_PX;
  const minWidthPct = Math.min(96, (minW / w) * 100);
  const widthPct = prevBounds
    ? Math.min(96, Math.max(prevBounds.widthPct, minWidthPct))
    : Math.min(92, (Math.min(RECORD_PLAYER_TARGET_WIDTH_PX, w * 0.92) / w) * 100);
  const heightPct = collapsed
    ? Math.min(90, (RECORD_PLAYER_COLLAPSED_H_PX / h) * 100)
    : Math.min(
        92,
        Math.max(
          (RECORD_PLAYER_EXPANDED_H_PX / h) * 100,
          savedExpandedHeightPct ?? 0
        )
      );
  const leftPct = prevBounds
    ? Math.min(Math.max(0, prevBounds.leftPct), Math.max(0, 98 - widthPct))
    : Math.max(2, 98 - widthPct);
  const topPct = prevBounds
    ? Math.min(Math.max(0, prevBounds.topPct), Math.max(0, 98 - heightPct))
    : 2.5;

  return { leftPct, topPct, widthPct, heightPct };
}

const DEFAULT_WINDOW_BOUNDS: Record<string, WindowBounds> = {
  "tab-1": { leftPct: 8, topPct: 4, widthPct: 76, heightPct: 84 },
  "tab-2": { leftPct: 10, topPct: 6, widthPct: 76, heightPct: 82 },
  "tab-3": { leftPct: 12, topPct: 8, widthPct: 74, heightPct: 80 },
  "tab-4": { leftPct: 9, topPct: 5, widthPct: 76, heightPct: 82 },
  "tab-5": { leftPct: 11, topPct: 7, widthPct: 70, heightPct: 76 },
  "tab-6": { leftPct: 67, topPct: 2.5, widthPct: 31, heightPct: 24 },
  "tab-7": { leftPct: 4, topPct: 14, widthPct: 36, heightPct: 50 },
  "tab-8": { leftPct: 14, topPct: 8, widthPct: 66, heightPct: 74 },
  "tab-9": { leftPct: 13, topPct: 7, widthPct: 70, heightPct: 78 },
  "tab-10": { leftPct: 15, topPct: 9, widthPct: 66, heightPct: 74 },
  "tab-12": { leftPct: 9, topPct: 5, widthPct: 80, heightPct: 84 },
  "tab-instagram": { leftPct: 16, topPct: 6, widthPct: 62, heightPct: 82 },
  "tab-linkedin": { leftPct: 18, topPct: 8, widthPct: 64, heightPct: 78 },
  "tab-github": { leftPct: 14, topPct: 6, widthPct: 70, heightPct: 82 },
};

function getInitialBounds(tabId: string): WindowBounds {
  return (
    DEFAULT_WINDOW_BOUNDS[tabId] ?? {
      leftPct: 7,
      topPct: 4,
      widthPct: 84,
      heightPct: 86,
    }
  );
}

/* =========================== DOUBLE-LINE FRAME =========================== */

function TempleFrame({
  title,
  pathText,
  onClose,
  bgClass = "bg-[#ffffff]",
  footerLeft = "More",
  footerRight = "EOF",
  className = "",
  children,
}: {
  title: string;
  pathText?: string;
  onClose?: () => void;
  bgClass?: string;
  footerLeft?: string;
  footerRight?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`relative border border-[#0000cc] p-[2px] ${bgClass} flex flex-col min-w-0 min-h-0 ${className}`}
    >
      <div className="relative flex-1 flex flex-col min-w-0 min-h-0 border border-[#0000cc]">
        {/* Top double-line embedded title bar */}
        <div className="pointer-events-none absolute -top-[9px] inset-x-1.5 z-10 flex items-center justify-between gap-1 leading-none">
          <span className="bg-[#0000cc] text-[#ffffff] px-1 py-[1px] text-[10px] font-bold uppercase tracking-wide shrink-0 whitespace-nowrap">
            {title}
          </span>
          {pathText && (
            <span className="bg-[#0000cc] text-[#e0ffff] px-1 py-[1px] text-[9px] font-bold truncate min-w-0 hidden @xs:inline">
              {pathText}
            </span>
          )}
          {onClose && (
            <button
              type="button"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={onClose}
              aria-label={`Hide ${title}`}
              className="pointer-events-auto bg-[#ffffff] hover:bg-[#cc0000] hover:text-[#ffffff] text-[#0000cc] px-0.5 text-[10px] font-black leading-none cursor-pointer shrink-0"
            >
              [X]
            </button>
          )}
        </div>

        <div className="flex-1 min-h-0 min-w-0 overflow-hidden pt-2.5 pb-1.5 flex flex-col">
          {children}
        </div>

        {/* Bottom border More / EOF indicators */}
        <div className="pointer-events-none absolute -bottom-[7px] inset-x-2 z-10 flex items-center justify-between leading-none text-[9px] font-bold text-[#0000cc]">
          <span className={`${bgClass} px-0.5`}>{footerLeft}</span>
          <span className={`${bgClass} px-0.5`}>{footerRight}</span>
        </div>
      </div>
    </div>
  );
}

/* =========================== FLOATING WINDOW =========================== */

function TempleFloatingWindow({
  tabId,
  title,
  pathText,
  zIndex,
  isVisible,
  isMaximized,
  noPadding = false,
  allowOverflow = false,
  minWidthPx,
  minHeightPx,
  bounds,
  containerRef,
  onFocus,
  onMoveResize,
  onMinimize,
  onToggleMaximize,
  onClose,
  children,
}: {
  tabId: string;
  title: string;
  pathText: string;
  zIndex: number;
  isVisible: boolean;
  isMaximized: boolean;
  noPadding?: boolean;
  allowOverflow?: boolean;
  minWidthPx?: number;
  minHeightPx?: number;
  bounds: WindowBounds;
  containerRef: React.RefObject<HTMLDivElement | null>;
  onFocus: () => void;
  onMoveResize: (tabId: string, next: WindowBounds) => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const dragRef = useRef<{
    pointerId: number;
    mode: "move" | "resize";
    startX: number;
    startY: number;
    startBounds: WindowBounds;
    containerW: number;
    containerH: number;
  } | null>(null);

  const startPointer = (
    e: ReactPointerEvent<HTMLDivElement>,
    mode: "move" | "resize"
  ) => {
    if (e.button !== 0 || isMaximized) return;
    e.stopPropagation();
    onFocus();
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;

    dragRef.current = {
      pointerId: e.pointerId,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      startBounds: bounds,
      containerW: rect.width,
      containerH: rect.height,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture errors
    }
  };

  const movePointer = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dxPct = ((e.clientX - drag.startX) / drag.containerW) * 100;
    const dyPct = ((e.clientY - drag.startY) / drag.containerH) * 100;

    if (drag.mode === "move") {
      const nextLeft = Math.min(
        Math.max(0, drag.startBounds.leftPct + dxPct),
        Math.max(0, 100 - Math.min(drag.startBounds.widthPct, 90))
      );
      const nextTop = Math.min(
        Math.max(0, drag.startBounds.topPct + dyPct),
        88
      );
      onMoveResize(tabId, {
        ...drag.startBounds,
        leftPct: nextLeft,
        topPct: nextTop,
      });
    } else {
      const minWPct = minWidthPx
        ? Math.min(95, (minWidthPx / drag.containerW) * 100)
        : 24;
      const minHPct = minHeightPx
        ? Math.min(95, (minHeightPx / drag.containerH) * 100)
        : 24;
      const nextWidth = Math.min(
        100 - drag.startBounds.leftPct,
        Math.max(minWPct, drag.startBounds.widthPct + dxPct)
      );
      const nextHeight = Math.min(
        100 - drag.startBounds.topPct,
        Math.max(minHPct, drag.startBounds.heightPct + dyPct)
      );
      onMoveResize(tabId, {
        ...drag.startBounds,
        widthPct: nextWidth,
        heightPct: nextHeight,
      });
    }
  };

  const endPointer = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
  };

  return (
    <div
      style={
        isMaximized
          ? { left: "0%", top: "0%", width: "100%", height: "100%", zIndex }
          : {
              left: `${bounds.leftPct}%`,
              top: `${bounds.topPct}%`,
              width: `${bounds.widthPct}%`,
              height: `${bounds.heightPct}%`,
              minWidth: minWidthPx ? `${minWidthPx}px` : undefined,
              minHeight: minHeightPx ? `${minHeightPx}px` : undefined,
              zIndex,
            }
      }
      onMouseDown={(e) => {
        e.stopPropagation();
        onFocus();
      }}
      className={`pointer-events-auto absolute border border-[#0000cc] p-[2px] bg-[#ffffff] shadow-[4px_4px_0_rgba(0,0,136,0.45)] flex-col ${
        isVisible ? "flex" : "hidden"
      }`}
    >
      <div className="relative flex-1 flex flex-col min-h-0 min-w-0 border border-[#0000cc]">
        {/* Draggable Header Bar */}
        <div
          onPointerDown={(e) => startPointer(e, "move")}
          onPointerMove={movePointer}
          onPointerUp={endPointer}
          onPointerCancel={endPointer}
          onDoubleClick={onToggleMaximize}
          className={`flex items-center justify-between gap-2 h-[22px] px-1.5 bg-[#0000cc] text-[#ffffff] border-b border-[#0000cc] select-none touch-none shrink-0 ${
            isMaximized ? "cursor-default" : "cursor-move"
          }`}
        >
          <span className="text-[11px] font-bold uppercase tracking-wide text-[#ffff55] truncate">
            {title}
          </span>
          <span className="text-[10px] text-[#55ffff] truncate hidden sm:inline min-w-0">
            {pathText}
          </span>
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={onMinimize}
              aria-label="Minimize"
              className="bg-[#ffffff] hover:bg-[#55ffff] text-[#0000cc] text-[10px] font-black px-1 leading-[14px] cursor-pointer"
            >
              [_]
            </button>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={onToggleMaximize}
              aria-label={isMaximized ? "Restore" : "Maximize"}
              className="bg-[#ffffff] hover:bg-[#55ffff] text-[#0000cc] text-[10px] font-black px-1 leading-[14px] cursor-pointer"
            >
              {isMaximized ? "[=]" : "[□]"}
            </button>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={onClose}
              aria-label="Close"
              className="bg-[#ffffff] hover:bg-[#cc0000] hover:text-[#ffffff] text-[#cc0000] text-[10px] font-black px-1 leading-[14px] cursor-pointer"
            >
              [X]
            </button>
          </div>
        </div>

        {/* Content */}
        <div
          className={
            noPadding
              ? `relative flex-1 flex flex-col min-h-0 ${
                  allowOverflow ? "overflow-visible" : "overflow-hidden"
                } bg-[#ffffff]`
              : "flex-1 p-2.5 overflow-auto bg-[#ffffff] scrollbar-retro"
          }
        >
          {children}
        </div>

        {/* Resize corner handle */}
        {!isMaximized && (
          <div
            onPointerDown={(e) => startPointer(e, "resize")}
            onPointerMove={movePointer}
            onPointerUp={endPointer}
            onPointerCancel={endPointer}
            title="Resize window"
            className="absolute right-0 bottom-0 z-20 w-3.5 h-3.5 bg-[#0000cc] cursor-nwse-resize touch-none flex items-end justify-end p-[1px]"
          >
            <span className="text-[8px] leading-none text-[#ffff55] font-bold">
              ◢
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================== SPLASH MODAL =========================== */

function TempleSplashModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Michael's Temple V5.4"
      onMouseDown={(e) => e.stopPropagation()}
      className="pointer-events-auto absolute inset-0 z-[6000] flex items-center justify-center p-4"
    >
      <div className="border-2 border-[#0000cc] p-[3px] bg-[#ffffff] shadow-[8px_8px_0_rgba(0,0,0,0.45)]">
        <div className="border-2 border-[#0000cc] bg-[#ffffff] px-8 py-5 flex flex-col items-center gap-3 text-center">
          <h2 className="text-[18px] sm:text-[20px] font-black tracking-wide text-[#000000]">
            Michael&apos;s Temple V5.4
          </h2>

          <img
            src="/media/templeos/templeoslogo.png"
            alt="Michael's Temple V5.4"
            draggable={false}
            className="w-36 h-auto sm:w-44 [image-rendering:pixelated] shrink-0 select-none"
          />

          <div className="leading-tight font-bold text-[#000000] text-[13px] sm:text-[14px]">
            <div>Public Domain</div>
            <div>Operating System</div>
          </div>

          <p className="text-[11px] sm:text-[12px] font-bold text-[#0000aa] leading-snug max-w-[260px]">
            Inspired by the mind of Terry A. Davis.
          </p>

          <button
            type="button"
            onClick={onClose}
            className="mt-1 bg-[#000000] hover:bg-[#0000cc] text-[#ffffff] px-4 py-1 text-[12px] font-bold tracking-wider uppercase border-2 border-[#000000] outline outline-1 outline-[#000000] cursor-pointer"
            style={{ boxShadow: "inset 0 0 0 2px #ffffff" }}
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
}

/* =========================== TOP BAR =========================== */

function TempleTopBar({
  menuOpen,
  isZoomedOut,
  onToggleMenu,
  onCloseMenu,
  onOpenTab,
  onOpenSocialTab,
  onNavigate,
  onOpenSplash,
  onRestorePanels,
  onExitTempleMode,
  onMatrixEscape,
  onZoomOutStart,
  openTaskIds,
  focusedTabId,
  minimizedTabs,
  onSelectTask,
}: {
  menuOpen: boolean;
  isZoomedOut: boolean;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
  onOpenTab: (tabId: string) => void;
  onOpenSocialTab: (tabId: string) => void;
  onNavigate: (href: string) => void;
  onOpenSplash: () => void;
  onRestorePanels: () => void;
  onExitTempleMode: () => void;
  onMatrixEscape?: () => void;
  onZoomOutStart?: () => void;
  openTaskIds: string[];
  focusedTabId: string | null;
  minimizedTabs: Record<string, boolean>;
  onSelectTask: (tabId: string) => void;
}) {
  const { zoomOut, resetTransform } = useControls();
  const [clockText, setClockText] = useState("");
  const isTransitioningRef = useRef(false);

  useEffect(() => {
    const updateClock = () => {
      const d = new Date();
      const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const pad = (n: number) => String(n).padStart(2, "0");
      setClockText(
        `${days[d.getDay()]} ${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(
          d.getHours()
        )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
      );
    };
    const initial = window.setTimeout(updateClock, 0);
    const interval = window.setInterval(updateClock, 1000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, []);

  const handleDeskToggle = async () => {
    if (isTransitioningRef.current) return;
    isTransitioningRef.current = true;
    const nextZoomedOut = !isZoomedOut;
    onCloseMenu();

    if (nextZoomedOut) {
      onZoomOutStart?.();
      await new Promise((resolve) => setTimeout(resolve, 450));
      onMatrixEscape?.();
      zoomOut(1, 1650, "easeInOutCubic");
      await new Promise((resolve) => setTimeout(resolve, 1650));
    } else {
      onMatrixEscape?.();
      resetTransform(1400, "easeInOutCubic");
      await new Promise((resolve) => setTimeout(resolve, 1400));
    }
    isTransitioningRef.current = false;
  };

  return (
    <div className="relative z-[7000] h-6 bg-[#0000cc] text-[#ffffff] px-2 flex items-center justify-between gap-2 text-[11px] font-bold tracking-wide shrink-0 select-none">
      {/* Left side: LOAD menu + TempleOS telemetry */}
      <div className="flex items-center gap-2 min-w-0">
        <div className="relative shrink-0">
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={onToggleMenu}
            className={`px-1.5 py-[1px] text-[11px] font-black cursor-pointer ${
              menuOpen
                ? "bg-[#ffff55] text-[#0000cc]"
                : "hover:bg-[#55ffff] hover:text-[#0000cc] text-[#ffffff]"
            }`}
          >
            LOAD
          </button>

          {menuOpen && (
            <div
              onMouseDown={(e) => e.stopPropagation()}
              className="absolute left-0 top-full mt-[2px] w-56 border-2 border-[#0000cc] p-[2px] bg-[#ffffff] text-[#000000] shadow-[5px_5px_0_rgba(0,0,0,0.45)] z-[7500]"
            >
              <div className="border border-[#0000cc] divide-y divide-[#0000cc]/25 text-[11px] max-h-[70vh] overflow-y-auto scrollbar-retro">
                <div className="px-2 py-1 bg-[#0000cc] text-[#ffff55] font-black text-[10px] uppercase">
                  Programs &amp; Files
                </div>
                {TEMPLE_DIRECTORY_ENTRIES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onCloseMenu();
                      if (item.kind === "tab") onOpenTab(item.target);
                      else if (item.kind === "social")
                        onOpenSocialTab(item.target);
                      else onNavigate(item.target);
                    }}
                    className="w-full text-left px-2 py-1 hover:bg-[#0000cc] hover:text-[#ffff55] flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="truncate font-bold">{item.label}</span>
                    <span className="text-[9px] opacity-70 shrink-0">
                      [{item.size}]
                    </span>
                  </button>
                ))}
                <div className="px-2 py-1 bg-[#0000cc] text-[#55ffff] font-black text-[10px] uppercase">
                  System
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onCloseMenu();
                    onOpenSplash();
                  }}
                  className="w-full text-left px-2 py-1 hover:bg-[#0000cc] hover:text-[#ffff55] cursor-pointer font-bold"
                >
                  Splash Dialog (?)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCloseMenu();
                    onRestorePanels();
                  }}
                  className="w-full text-left px-2 py-1 hover:bg-[#0000cc] hover:text-[#ffff55] cursor-pointer font-bold"
                >
                  Restore Home Panels
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void handleDeskToggle();
                  }}
                  className="w-full text-left px-2 py-1 hover:bg-[#0000cc] hover:text-[#ffff55] cursor-pointer font-bold"
                >
                  {isZoomedOut ? "Zoom Into Monitor" : "Zoom Out to Desk"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCloseMenu();
                    onExitTempleMode();
                  }}
                  className="w-full text-left px-2 py-1 text-[#cc0000] hover:bg-[#cc0000] hover:text-[#ffffff] cursor-pointer font-bold"
                >
                  Exit to Classic MTOS
                </button>
              </div>
            </div>
          )}
        </div>

        <span className="text-[#ffffff] tabular-nums truncate shrink-0">
          {clockText || "Mon 12/28 --:--:--"}
        </span>
        <span className="text-[#55ffff] hidden md:inline shrink-0">
          FPS:60
        </span>
        <span className="text-[#ffff55] hidden lg:inline shrink-0">
          Mem:001629EA00 CPU4
        </span>

        {/* Compact inline window switcher */}
        {openTaskIds.length > 0 && (
          <div className="flex items-center gap-1 overflow-x-auto min-w-0 ml-1 scrollbar-dock">
            {openTaskIds.map((id) => {
              const isFocused = id === focusedTabId;
              const isMin = Boolean(minimizedTabs[id]);
              const label =
                SHORT_TAB_NAMES[id] ??
                OS_GAMES.find((g) => g.tabId === id)?.title ??
                id;
              return (
                <button
                  key={id}
                  type="button"
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={() => onSelectTask(id)}
                  title={isMin ? `Restore ${label}` : label}
                  className={`px-1.5 py-[1px] text-[10px] font-bold whitespace-nowrap cursor-pointer shrink-0 border ${
                    isFocused
                      ? "bg-[#ffff55] text-[#0000cc] border-[#ffffff]"
                      : isMin
                      ? "bg-[#000066] text-[#aaaaaa] border-[#5555ff]"
                      : "bg-[#00aaaa] text-[#000000] border-[#ffffff] hover:bg-[#55ffff]"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Right side: DESK + CTRL SHIFT + ? */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => {
            void handleDeskToggle();
          }}
          className="px-1.5 py-[1px] bg-[#00aaaa] hover:bg-[#55ffff] text-[#000000] text-[10px] font-black cursor-pointer"
        >
          {isZoomedOut ? "ZOOM IN" : "DESK"}
        </button>
        <span className="hidden sm:inline text-[#e0e0e0]">CTRL SHIFT</span>
        <button
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={onOpenSplash}
          aria-label="Open TempleOS splash dialog"
          className="px-1.5 py-[1px] bg-[#0000cc] hover:bg-[#ffff55] hover:text-[#0000cc] text-[#ffff55] font-black cursor-pointer"
        >
          ?
        </button>
      </div>
    </div>
  );
}

/* =========================== MAIN TEMPLE OS SCREEN =========================== */

export interface TempleOsScreenProps {
  isBooting: boolean;
  isPoweredOff: boolean;
  isInteractionDisabled: boolean;
  isZoomedOut: boolean;
  isInteractingTab: boolean;
  scamsDisabled: boolean;
  isGuitarGameActive: boolean;
  adamModeEnabled: boolean;
  isHiddenMusicUnlocked: boolean;
  hiddenTracks: readonly Track[];
  gamesDirectory: FileExplorerDirectory;
  openTabs: Record<string, boolean>;
  minimizedTabs: Record<string, boolean>;
  maximizedTabs: Record<string, boolean>;
  dockOrder: string[];
  activeZ: Record<string, number>;
  fileExplorerNavs: Record<string, FileExplorerNavCommand | null>;
  expandedPreviewFile: FileExplorerFile | null;
  screenEl: HTMLDivElement | null;
  allocateNextZ: () => number;
  bringToFront: (id: string) => void;
  openTabWindow: (tabId: string) => void;
  openSocialTab: (tabId: string) => void;
  minimizeTab: (tabId: string, e?: React.MouseEvent) => void;
  toggleMaximizeTab: (tabId: string, e?: React.MouseEvent) => void;
  restoreTabFromDock: (tabId: string) => void;
  closeTab: (tabId: string, e?: React.MouseEvent) => void;
  syncFileExplorerFromConsole: (tabId: string, pathIds: string[]) => void;
  openFileExplorerFromConsole: (
    tabId: string,
    pathIds: string[],
    previewFileId?: string | null
  ) => void;
  navigateToRoute: (href: string) => void;
  setExpandedPreviewFile: (file: FileExplorerFile | null) => void;
  setScamsDisabled: (disabled: boolean) => void;
  onEnableAdamMode: () => void;
  onTriggerTempleMode: () => void;
  onExitTempleMode: () => void;
  onMatrixEscape?: () => void;
  onZoomOutStart?: () => void;
  onRecordPlayerControlsCollapseChange: (collapsed: boolean) => void;
}

export function TempleOsScreen(props: TempleOsScreenProps) {
  const {
    isBooting,
    isPoweredOff,
    isInteractionDisabled,
    isZoomedOut,
    isInteractingTab,
    scamsDisabled,
    isGuitarGameActive,
    adamModeEnabled,
    isHiddenMusicUnlocked,
    hiddenTracks,
    gamesDirectory,
    openTabs,
    minimizedTabs,
    maximizedTabs,
    dockOrder,
    activeZ,
    fileExplorerNavs,
    expandedPreviewFile,
    screenEl,
    allocateNextZ,
    bringToFront,
    openTabWindow,
    openSocialTab,
    minimizeTab,
    toggleMaximizeTab,
    restoreTabFromDock,
    closeTab,
    syncFileExplorerFromConsole,
    openFileExplorerFromConsole,
    navigateToRoute,
    setExpandedPreviewFile,
    setScamsDisabled,
    onEnableAdamMode,
    onTriggerTempleMode,
    onExitTempleMode,
    onMatrixEscape,
    onZoomOutStart,
    onRecordPlayerControlsCollapseChange,
  } = props;

  const [menuOpen, setMenuOpen] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [godWord, setGodWord] = useState(INITIAL_GOD_WORD);
  const [hiddenPanels, setHiddenPanels] = useState<Record<string, boolean>>({});
  const [windowBounds, setWindowBounds] = useState<
    Record<string, WindowBounds>
  >({});
  const [isRecordPlayerCollapsed, setIsRecordPlayerCollapsed] = useState(true);
  const recordPlayerExpandedHeightPctRef = useRef<number | null>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);

  const handleMoveResize = useCallback(
    (tabId: string, next: WindowBounds) => {
      setWindowBounds((prev) => ({ ...prev, [tabId]: next }));
    },
    []
  );

  const handleTempleRecordPlayerCollapseChange = useCallback(
    (collapsed: boolean) => {
      setIsRecordPlayerCollapsed(collapsed);
      onRecordPlayerControlsCollapseChange(collapsed);
      if (maximizedTabs["tab-6"]) return;

      setWindowBounds((prev) => {
        const current = prev["tab-6"];
        if (collapsed && current && current.heightPct > 0) {
          recordPlayerExpandedHeightPctRef.current = current.heightPct;
        }
        return {
          ...prev,
          "tab-6": computeRecordPlayerBounds(
            workspaceRef.current,
            collapsed,
            current,
            recordPlayerExpandedHeightPctRef.current
          ),
        };
      });
    },
    [maximizedTabs, onRecordPlayerControlsCollapseChange]
  );

  const openTempleTabWindow = useCallback(
    (tabId: string) => {
      if (tabId === "tab-6" && !openTabs["tab-6"]) {
        setIsRecordPlayerCollapsed(true);
        recordPlayerExpandedHeightPctRef.current = null;
        setWindowBounds((prev) => ({
          ...prev,
          "tab-6": computeRecordPlayerBounds(workspaceRef.current, true),
        }));
      }
      openTabWindow(tabId);
    },
    [openTabs, openTabWindow]
  );

  const closeTempleTab = useCallback(
    (tabId: string, e?: React.MouseEvent) => {
      if (tabId === "tab-6") {
        setIsRecordPlayerCollapsed(true);
        recordPlayerExpandedHeightPctRef.current = null;
        setWindowBounds((prev) => {
          if (!("tab-6" in prev)) return prev;
          const next = { ...prev };
          delete next["tab-6"];
          return next;
        });
      }
      closeTab(tabId, e);
    },
    [closeTab]
  );

  const hidePanel = (panelId: string) => {
    setHiddenPanels((prev) => ({ ...prev, [panelId]: true }));
  };

  const restorePanels = () => {
    setHiddenPanels({});
  };

  const visibleGames = adamModeEnabled ? [...STANDARD_OS_GAMES, ...ADAM_MODE_GAMES] : STANDARD_OS_GAMES;

  const openTaskIds = useMemo(
    () => dockOrder.filter((id) => openTabs[id]),
    [dockOrder, openTabs]
  );

  const focusedTabId = useMemo(() => {
    let bestId: string | null = null;
    let bestZ = -Infinity;
    for (const id of openTaskIds) {
      if (minimizedTabs[id]) continue;
      const z = activeZ[id] ?? 0;
      if (z >= bestZ) {
        bestZ = z;
        bestId = id;
      }
    }
    return bestId;
  }, [openTaskIds, minimizedTabs, activeZ]);

  const showTopRow =
    !hiddenPanels.directory || !hiddenPanels.godword || !hiddenPanels.games;
  const showBottomRow = !hiddenPanels.cmd || !hiddenPanels.about;

  return (
    <div
      onMouseDown={() => {
        if (menuOpen) setMenuOpen(false);
      }}
      className="relative flex flex-col flex-1 w-full h-full bg-[#efefef] text-[#000000] overflow-hidden"
    >
      {/* Authentic Solid Blue TempleOS Top Menu Bar */}
      <TempleTopBar
        menuOpen={menuOpen}
        isZoomedOut={isZoomedOut}
        onToggleMenu={() => setMenuOpen((prev) => !prev)}
        onCloseMenu={() => setMenuOpen(false)}
        onOpenTab={openTempleTabWindow}
        onOpenSocialTab={openSocialTab}
        onNavigate={navigateToRoute}
        onOpenSplash={() => setShowSplash(true)}
        onRestorePanels={restorePanels}
        onExitTempleMode={onExitTempleMode}
        onMatrixEscape={onMatrixEscape}
        onZoomOutStart={onZoomOutStart}
        openTaskIds={openTaskIds}
        focusedTabId={focusedTabId}
        minimizedTabs={minimizedTabs}
        onSelectTask={restoreTabFromDock}
      />

      {/* Main Tiled TempleOS Workspace + Floating Windows */}
      <div
        ref={workspaceRef}
        className="relative flex-1 min-h-0 w-full overflow-hidden p-2.5 pt-3.5 pb-3"
      >
        {/* Static Tiled TempleOS Panels (matching reference screenshots) */}
        <div
          className={`w-full h-full grid gap-3 ${
            showTopRow && showBottomRow
              ? "grid-rows-[minmax(0,44%)_minmax(0,56%)]"
              : "grid-rows-1"
          }`}
        >
          {showTopRow && (
            <div
              className="grid gap-3 min-h-0"
              style={{
                gridTemplateColumns: [
                  !hiddenPanels.directory ? "minmax(0, 1.15fr)" : "",
                  !hiddenPanels.godword ? "minmax(0, 1fr)" : "",
                  !hiddenPanels.games ? "minmax(0, 1.1fr)" : "",
                ]
                  .filter(Boolean)
                  .join(" "),
              }}
            >
              {/* DIRECTORY Panel */}
              {!hiddenPanels.directory && (
                <TempleFrame
                  title="DIRECTORY"
                  pathText="C:/Home/PersonalMenu.DD.Z"
                  onClose={() => hidePanel("directory")}
                  className="@container"
                >
                  <div className="flex-1 min-h-0 overflow-y-auto px-2 py-1 text-[11px] leading-snug scrollbar-retro">
                    <div className="text-[#008800] font-bold mb-1">
                      {"// Use LOAD or click any file below"}
                    </div>
                    <div className="space-y-0.5">
                      {TEMPLE_DIRECTORY_ENTRIES.map((entry) => (
                        <div
                          key={entry.id}
                          className="flex items-center gap-1 min-w-0 whitespace-nowrap"
                        >
                          <span className="text-[#000000] text-[10px] shrink-0 hidden @sm:inline">
                            {entry.date}
                          </span>
                          <span className="text-[#555555] text-[10px] shrink-0 hidden @lg:inline">
                            [{entry.size}]
                          </span>
                          <button
                            type="button"
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={() => {
                              if (entry.kind === "tab")
                                openTempleTabWindow(entry.target);
                              else if (entry.kind === "social")
                                openSocialTab(entry.target);
                              else navigateToRoute(entry.target);
                            }}
                            style={{ color: entry.color }}
                            className="underline font-bold hover:bg-[#0000cc] hover:text-[#ffff55] px-0.5 truncate cursor-pointer text-left"
                          >
                            {entry.label}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </TempleFrame>
              )}

              {/* GOD WORD Panel (authentic gray interior + orange badge + NEW WORD button) */}
              {!hiddenPanels.godword && (
                <TempleFrame
                  title="GOD WORD"
                  pathText="C:/Home/GodWord.HC"
                  bgClass="bg-[#b2b2b2]"
                  onClose={() => hidePanel("godword")}
                  className="@container"
                >
                  <div className="flex-1 min-h-0 flex flex-col justify-between gap-2 px-2.5 py-1 overflow-y-auto scrollbar-retro">
                    <p className="text-[11px] sm:text-[12px] leading-snug text-[#000088] font-bold break-words">
                      <span className="inline-block bg-[#e04819] text-[#ffff55] px-1 mr-1.5 font-black">
                        God says:
                      </span>
                      {godWord}
                    </p>
                    <div className="flex justify-center pt-1 pb-0.5 shrink-0">
                      <button
                        type="button"
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={() => setGodWord(generateGodWord())}
                        className="bg-[#000000] hover:bg-[#0000cc] text-[#ffffff] px-3 py-1 text-[11px] font-bold tracking-wider uppercase cursor-pointer border-2 border-[#000000]"
                        style={{ boxShadow: "inset 0 0 0 2px #ffffff" }}
                      >
                        NEW WORD
                      </button>
                    </div>
                  </div>
                </TempleFrame>
              )}

              {/* GAMES Panel (matching Image 1 & Image 4 Fun Games grid) */}
              {!hiddenPanels.games && (
                <TempleFrame
                  title="GAMES"
                  pathText="C:/Home/FunGames.DD.Z"
                  onClose={() => hidePanel("games")}
                  className="@container"
                >
                  <div className="flex-1 min-h-0 overflow-y-auto px-2.5 py-1 scrollbar-retro">
                    <div className="text-[#008800] font-bold text-[11px] mb-1.5">
                      {"// Make games, dont play them!"}
                    </div>
                    <div className="grid grid-cols-3 gap-x-2 gap-y-2.5 items-start">
                      {visibleGames.map((game, idx) => (
                        <button
                          key={game.id}
                          type="button"
                          onMouseDown={(e) => e.stopPropagation()}
                          onClick={() => openTempleTabWindow(game.tabId)}
                          className="flex flex-col items-center gap-0.5 hover:bg-[#0000cc]/10 p-0.5 cursor-pointer"
                        >
                          <img
                            src={game.icon}
                            alt={game.title}
                            draggable={false}
                            className="w-8 h-8 object-contain [image-rendering:pixelated]"
                          />
                          <span
                            style={{
                              color:
                                GAME_LABEL_COLORS[idx % GAME_LABEL_COLORS.length],
                            }}
                            className="text-[9px] font-black uppercase leading-tight text-center line-clamp-2 break-words"
                          >
                            {game.title}
                          </span>
                        </button>
                      ))}
                      <button
                        type="button"
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={() => openTempleTabWindow("tab-6")}
                        className="flex flex-col items-center gap-0.5 hover:bg-[#0000cc]/10 p-0.5 cursor-pointer"
                      >
                        <img
                          src="/media/osScreen/recordplayericon.png"
                          alt="Record Player"
                          draggable={false}
                          className="w-8 h-8 object-contain [image-rendering:pixelated]"
                        />
                        <span className="text-[9px] font-black uppercase leading-tight text-center text-[#aa00aa]">
                          Music
                        </span>
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={() => openTempleTabWindow("tab-9")}
                        className="flex flex-col items-center gap-0.5 hover:bg-[#0000cc]/10 p-0.5 cursor-pointer"
                      >
                        <img
                          src="/media/osScreen/reviewsicon.png"
                          alt="Reviews"
                          draggable={false}
                          className="w-8 h-8 object-contain [image-rendering:pixelated]"
                        />
                        <span className="text-[9px] font-black uppercase leading-tight text-center text-[#aa5500]">
                          Reviews
                        </span>
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={() => openTempleTabWindow("tab-12")}
                        className="flex flex-col items-center gap-0.5 hover:bg-[#0000cc]/10 p-0.5 cursor-pointer"
                      >
                        <img
                          src="/media/osScreen/travellogsicon.svg"
                          alt="Travel Logs"
                          draggable={false}
                          className="w-8 h-8 object-contain [image-rendering:pixelated]"
                        />
                        <span className="text-[9px] font-black uppercase leading-tight text-center text-[#008800]">
                          Travel
                        </span>
                      </button>
                    </div>
                  </div>
                </TempleFrame>
              )}
            </div>
          )}

          {showBottomRow && (
            <div
              className="grid gap-3 min-h-0"
              style={{
                gridTemplateColumns: [
                  !hiddenPanels.cmd ? "minmax(0, 1.15fr)" : "",
                  !hiddenPanels.about ? "minmax(0, 1fr)" : "",
                ]
                  .filter(Boolean)
                  .join(" "),
              }}
            >
              {/* COMMAND LINE / ADAM SHELL Panel (matching Image 2 & Image 4!) */}
              {!hiddenPanels.cmd && (
                <TempleFrame
                  title="COMMAND LINE"
                  pathText="T:/Home/Adam.HC"
                  onClose={() => hidePanel("cmd")}
                  className="@container"
                >
                  <div className="px-2.5 pt-0.5 pb-1 border-b border-[#0000cc]/30 text-center shrink-0">
                    <div className="text-[#cc00cc] font-black text-[13px] leading-tight">
                      Michael&apos;s Temple V5.4
                    </div>
                    <div className="text-[#0000cc] font-bold text-[10px]">
                      Public Domain Operating System
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] mt-0.5">
                      <button
                        type="button"
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={() => openTempleTabWindow("tab-1")}
                        className="text-[#cc0000] underline font-bold hover:bg-[#0000cc] hover:text-[#ffff55] px-0.5 cursor-pointer"
                      >
                        About &amp; Index
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={() => openTempleTabWindow("tab-10")}
                        className="text-[#cc0000] underline font-bold hover:bg-[#0000cc] hover:text-[#ffff55] px-0.5 cursor-pointer"
                      >
                        Quick Start: Games
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 min-h-0 flex flex-col">
                    <ConsolePage
                      isVisible={!isBooting && !isPoweredOff}
                      onOpenTab={openTempleTabWindow}
                      onOpenSocialTab={openSocialTab}
                      onSyncFileExplorer={syncFileExplorerFromConsole}
                      onOpenFileExplorer={openFileExplorerFromConsole}
                      onNavigate={navigateToRoute}
                      onFocusWindow={() => {}}
                      onClose={() => hidePanel("cmd")}
                      scamsDisabled={scamsDisabled}
                      onSetScamsDisabled={setScamsDisabled}
                      adamModeEnabled={adamModeEnabled}
                      onEnableAdamMode={onEnableAdamMode}
                      isTempleMode
                      onTriggerTempleMode={onTriggerTempleMode}
                      onExitTempleMode={onExitTempleMode}
                    />
                  </div>
                </TempleFrame>
              )}

              {/* ABOUT Panel (matching Image 1's bottom-right Wikipedia Fork card!) */}
              {!hiddenPanels.about && (
                <TempleFrame
                  title="ABOUT"
                  pathText="C:/Home/AboutMe.DD.Z"
                  onClose={() => hidePanel("about")}
                  className="@container"
                >
                  <div className="flex-1 min-h-0 overflow-y-auto px-2.5 py-1 text-[11px] leading-relaxed text-[#000000] space-y-2 scrollbar-retro">
                    <div>
                      <div className="bg-[#000000] text-[#ffffff] font-bold px-1.5 py-[1px] mb-1 truncate">
                        ---- What is Michael&apos;s Temple? ----
                      </div>
                      <p>
                        Michael&apos;s Temple V5.4 is a biblical-themed retro
                        desktop tribute built inside{" "}
                        <span className="font-bold text-[#0000cc]">
                          Michael Tahirovic&apos;s
                        </span>{" "}
                        portfolio OS. Every tab, game, record player, review
                        board, and console command works right inside Ring-0.
                      </p>
                      <button
                        type="button"
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={() => openTempleTabWindow("tab-1")}
                        className="mt-1 text-[#cc0000] underline font-bold hover:bg-[#0000cc] hover:text-[#ffff55] px-0.5 cursor-pointer"
                      >
                        Read more
                      </button>
                    </div>

                    <div className="border-t border-[#0000cc]/40 pt-1.5">
                      <div className="bg-[#000000] text-[#ffffff] font-bold px-1.5 py-[1px] mb-1.5 truncate">
                        ---- 01. About Michael Tahirovic ----
                      </div>
                      <div className="flex gap-2 items-start">
                        <div className="shrink-0 border-2 border-[#cc0000] p-[1px] bg-[#ffffff]">
                          <img
                            src="/media/aboutMe/mike.jpeg"
                            alt="Michael Tahirovic"
                            className="w-16 h-20 object-cover [image-rendering:pixelated]"
                          />
                        </div>
                        <div className="space-y-1 min-w-0">
                          <p>
                            BBA &amp; Computer Science double degree student at
                            Wilfrid Laurier University focused on software
                            engineering, solutions, and creative web systems.
                          </p>
                          <div className="flex flex-wrap gap-x-2 gap-y-0.5">
                            <button
                              type="button"
                              onMouseDown={(e) => e.stopPropagation()}
                              onClick={() => openTempleTabWindow("tab-2")}
                              className="text-[#cc0000] underline font-bold hover:bg-[#0000cc] hover:text-[#ffff55] cursor-pointer"
                            >
                              Projects
                            </button>
                            <button
                              type="button"
                              onMouseDown={(e) => e.stopPropagation()}
                              onClick={() => openTempleTabWindow("tab-3")}
                              className="text-[#cc0000] underline font-bold hover:bg-[#0000cc] hover:text-[#ffff55] cursor-pointer"
                            >
                              Employment
                            </button>
                            <button
                              type="button"
                              onMouseDown={(e) => e.stopPropagation()}
                              onClick={() => openTempleTabWindow("tab-4")}
                              className="text-[#cc0000] underline font-bold hover:bg-[#0000cc] hover:text-[#ffff55] cursor-pointer"
                            >
                              Education
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </TempleFrame>
              )}
            </div>
          )}

          {!showTopRow && !showBottomRow && (
            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={restorePanels}
                className="bg-[#0000cc] text-[#ffff55] px-4 py-2 text-xs font-bold border-2 border-[#000000] cursor-pointer"
                style={{ boxShadow: "inset 0 0 0 2px #ffffff" }}
              >
                RESTORE TEMPLE PANELS
              </button>
            </div>
          )}
        </div>

        {/* Floating App Windows Layer (shares allocateNextZ with ScamPopups) */}
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          <TempleFloatingWindow
            tabId="tab-1"
            title="ABOUT ME"
            pathText="C:/Home/AboutMe.DD.Z"
            zIndex={activeZ["tab-1"] ?? 2}
            isVisible={Boolean(openTabs["tab-1"]) && !minimizedTabs["tab-1"]}
            isMaximized={Boolean(maximizedTabs["tab-1"])}
            bounds={windowBounds["tab-1"] ?? getInitialBounds("tab-1")}
            containerRef={workspaceRef}
            onFocus={() => bringToFront("tab-1")}
            onMoveResize={handleMoveResize}
            onMinimize={() => minimizeTab("tab-1")}
            onToggleMaximize={() => toggleMaximizeTab("tab-1")}
            onClose={() => closeTab("tab-1")}
          >
            <AboutMePage onOpenSocialTab={openSocialTab} />
          </TempleFloatingWindow>

          <TempleFloatingWindow
            tabId="tab-2"
            title="PROJECTS"
            pathText="C:/Home/Projects.CPP.Z"
            zIndex={activeZ["tab-2"] ?? 2}
            isVisible={Boolean(openTabs["tab-2"]) && !minimizedTabs["tab-2"]}
            isMaximized={Boolean(maximizedTabs["tab-2"])}
            bounds={windowBounds["tab-2"] ?? getInitialBounds("tab-2")}
            containerRef={workspaceRef}
            onFocus={() => bringToFront("tab-2")}
            onMoveResize={handleMoveResize}
            onMinimize={() => minimizeTab("tab-2")}
            onToggleMaximize={() => toggleMaximizeTab("tab-2")}
            onClose={() => closeTab("tab-2")}
          >
            <ProjectsPage />
          </TempleFloatingWindow>

          <TempleFloatingWindow
            tabId="tab-3"
            title="EMPLOYMENT"
            pathText="C:/Home/Employment.DD.Z"
            zIndex={activeZ["tab-3"] ?? 2}
            isVisible={Boolean(openTabs["tab-3"]) && !minimizedTabs["tab-3"]}
            isMaximized={Boolean(maximizedTabs["tab-3"])}
            bounds={windowBounds["tab-3"] ?? getInitialBounds("tab-3")}
            containerRef={workspaceRef}
            onFocus={() => bringToFront("tab-3")}
            onMoveResize={handleMoveResize}
            onMinimize={() => minimizeTab("tab-3")}
            onToggleMaximize={() => toggleMaximizeTab("tab-3")}
            onClose={() => closeTab("tab-3")}
          >
            <EmploymentPage />
          </TempleFloatingWindow>

          <TempleFloatingWindow
            tabId="tab-4"
            title="EDUCATION"
            pathText="C:/Home/Education.DD.Z"
            zIndex={activeZ["tab-4"] ?? 2}
            isVisible={Boolean(openTabs["tab-4"]) && !minimizedTabs["tab-4"]}
            isMaximized={Boolean(maximizedTabs["tab-4"])}
            bounds={windowBounds["tab-4"] ?? getInitialBounds("tab-4")}
            containerRef={workspaceRef}
            onFocus={() => bringToFront("tab-4")}
            onMoveResize={handleMoveResize}
            onMinimize={() => minimizeTab("tab-4")}
            onToggleMaximize={() => toggleMaximizeTab("tab-4")}
            onClose={() => closeTab("tab-4")}
          >
            <EducationPage />
          </TempleFloatingWindow>

          <TempleFloatingWindow
            tabId="tab-5"
            title="CONSOLE"
            pathText="T:/Home/Adam.HC"
            noPadding
            zIndex={activeZ["tab-5"] ?? 2}
            isVisible={Boolean(openTabs["tab-5"]) && !minimizedTabs["tab-5"]}
            isMaximized={Boolean(maximizedTabs["tab-5"])}
            bounds={windowBounds["tab-5"] ?? getInitialBounds("tab-5")}
            containerRef={workspaceRef}
            onFocus={() => bringToFront("tab-5")}
            onMoveResize={handleMoveResize}
            onMinimize={() => minimizeTab("tab-5")}
            onToggleMaximize={() => toggleMaximizeTab("tab-5")}
            onClose={() => closeTab("tab-5")}
          >
            <ConsolePage
              isVisible={Boolean(openTabs["tab-5"]) && !minimizedTabs["tab-5"]}
              onOpenTab={openTempleTabWindow}
              onOpenSocialTab={openSocialTab}
              onSyncFileExplorer={syncFileExplorerFromConsole}
              onOpenFileExplorer={openFileExplorerFromConsole}
              onNavigate={navigateToRoute}
              onFocusWindow={() => bringToFront("tab-5")}
              onClose={() => closeTab("tab-5")}
              scamsDisabled={scamsDisabled}
              onSetScamsDisabled={setScamsDisabled}
              adamModeEnabled={adamModeEnabled}
              onEnableAdamMode={onEnableAdamMode}
              isTempleMode
              onTriggerTempleMode={onTriggerTempleMode}
              onExitTempleMode={onExitTempleMode}
            />
          </TempleFloatingWindow>

          <TempleFloatingWindow
            tabId="tab-6"
            title="RECORD PLAYER"
            pathText="C:/Home/RecordPlayer.SND.Z"
            noPadding
            allowOverflow
            minWidthPx={
              isRecordPlayerCollapsed
                ? RECORD_PLAYER_COLLAPSED_MIN_W_PX
                : RECORD_PLAYER_EXPANDED_MIN_W_PX
            }
            minHeightPx={isRecordPlayerCollapsed ? 172 : 284}
            zIndex={activeZ["tab-6"] ?? 2}
            isVisible={Boolean(openTabs["tab-6"]) && !minimizedTabs["tab-6"]}
            isMaximized={Boolean(maximizedTabs["tab-6"])}
            bounds={windowBounds["tab-6"] ?? getInitialBounds("tab-6")}
            containerRef={workspaceRef}
            onFocus={() => bringToFront("tab-6")}
            onMoveResize={handleMoveResize}
            onMinimize={() => minimizeTab("tab-6")}
            onToggleMaximize={() => toggleMaximizeTab("tab-6")}
            onClose={() => closeTempleTab("tab-6")}
          >
            <RecordPlayerPage
              isOpen={Boolean(openTabs["tab-6"])}
              isPoweredOff={isPoweredOff}
              isBooting={isBooting}
              isZoomedOut={isZoomedOut}
              isMaximized={Boolean(maximizedTabs["tab-6"])}
              isHiddenMusicUnlocked={isHiddenMusicUnlocked}
              hiddenTracks={hiddenTracks}
              onFocusWindow={() => bringToFront("tab-6")}
              onControlsCollapsedChange={handleTempleRecordPlayerCollapseChange}
            />
          </TempleFloatingWindow>

          <TempleFloatingWindow
            tabId="tab-7"
            title="NOTES"
            pathText="C:/Home/Notes.TXT.Z"
            noPadding
            zIndex={activeZ["tab-7"] ?? 2}
            isVisible={Boolean(openTabs["tab-7"]) && !minimizedTabs["tab-7"]}
            isMaximized={Boolean(maximizedTabs["tab-7"])}
            bounds={windowBounds["tab-7"] ?? getInitialBounds("tab-7")}
            containerRef={workspaceRef}
            onFocus={() => bringToFront("tab-7")}
            onMoveResize={handleMoveResize}
            onMinimize={() => minimizeTab("tab-7")}
            onToggleMaximize={() => toggleMaximizeTab("tab-7")}
            onClose={() => closeTab("tab-7")}
          >
            <NotesPage isOpen={Boolean(openTabs["tab-7"])} />
          </TempleFloatingWindow>

          <TempleFloatingWindow
            tabId="tab-8"
            title="RECYCLE BIN"
            pathText="C:/Home/RecycleBin/"
            noPadding
            zIndex={activeZ["tab-8"] ?? 2}
            isVisible={Boolean(openTabs["tab-8"]) && !minimizedTabs["tab-8"]}
            isMaximized={Boolean(maximizedTabs["tab-8"])}
            bounds={windowBounds["tab-8"] ?? getInitialBounds("tab-8")}
            containerRef={workspaceRef}
            onFocus={() => bringToFront("tab-8")}
            onMoveResize={handleMoveResize}
            onMinimize={() => minimizeTab("tab-8")}
            onToggleMaximize={() => toggleMaximizeTab("tab-8")}
            onClose={() => closeTab("tab-8")}
          >
            <FileExplorer
              root={RECYCLE_BIN_DIRECTORY}
              isOpen={Boolean(openTabs["tab-8"])}
              externalNav={fileExplorerNavs["tab-8"] ?? null}
              onOpenTab={openTempleTabWindow}
              onNavigate={navigateToRoute}
              onExpandPreview={setExpandedPreviewFile}
            />
          </TempleFloatingWindow>

          <TempleFloatingWindow
            tabId="tab-9"
            title="REVIEWS"
            pathText="C:/Home/Reviews.CPP.Z"
            zIndex={activeZ["tab-9"] ?? 2}
            isVisible={Boolean(openTabs["tab-9"]) && !minimizedTabs["tab-9"]}
            isMaximized={Boolean(maximizedTabs["tab-9"])}
            bounds={windowBounds["tab-9"] ?? getInitialBounds("tab-9")}
            containerRef={workspaceRef}
            onFocus={() => bringToFront("tab-9")}
            onMoveResize={handleMoveResize}
            onMinimize={() => minimizeTab("tab-9")}
            onToggleMaximize={() => toggleMaximizeTab("tab-9")}
            onClose={() => closeTab("tab-9")}
          >
            <ReviewsPage isOpen={Boolean(openTabs["tab-9"])} />
          </TempleFloatingWindow>

          <TempleFloatingWindow
            tabId="tab-10"
            title="GAMES"
            pathText="C:/Home/Games/"
            noPadding
            zIndex={activeZ["tab-10"] ?? 2}
            isVisible={Boolean(openTabs["tab-10"]) && !minimizedTabs["tab-10"]}
            isMaximized={Boolean(maximizedTabs["tab-10"])}
            bounds={windowBounds["tab-10"] ?? getInitialBounds("tab-10")}
            containerRef={workspaceRef}
            onFocus={() => bringToFront("tab-10")}
            onMoveResize={handleMoveResize}
            onMinimize={() => minimizeTab("tab-10")}
            onToggleMaximize={() => toggleMaximizeTab("tab-10")}
            onClose={() => closeTab("tab-10")}
          >
            <FileExplorer
              root={gamesDirectory}
              isOpen={Boolean(openTabs["tab-10"])}
              externalNav={fileExplorerNavs["tab-10"] ?? null}
              onOpenTab={openTempleTabWindow}
              onNavigate={navigateToRoute}
              onExpandPreview={setExpandedPreviewFile}
            />
          </TempleFloatingWindow>

          <TempleFloatingWindow
            tabId="tab-11"
            title="MICHAELAI"
            pathText="C:/Home/MichaelAi.HC"
            noPadding
            zIndex={activeZ["tab-11"] ?? 2}
            isVisible={Boolean(openTabs["tab-11"]) && !minimizedTabs["tab-11"]}
            isMaximized={Boolean(maximizedTabs["tab-11"])}
            bounds={windowBounds["tab-11"] ?? getInitialBounds("tab-11")}
            containerRef={workspaceRef}
            onFocus={() => bringToFront("tab-11")}
            onMoveResize={handleMoveResize}
            onMinimize={() => minimizeTab("tab-11")}
            onToggleMaximize={() => toggleMaximizeTab("tab-11")}
            onClose={() => closeTab("tab-11")}
          >
            <MichaelAiChat />
          </TempleFloatingWindow>

          <TempleFloatingWindow
            tabId="tab-12"
            title="TRAVEL LOGS"
            pathText="C:/Home/TravelLogs.MAP"
            noPadding
            zIndex={activeZ["tab-12"] ?? 2}
            isVisible={Boolean(openTabs["tab-12"]) && !minimizedTabs["tab-12"]}
            isMaximized={Boolean(maximizedTabs["tab-12"])}
            bounds={windowBounds["tab-12"] ?? getInitialBounds("tab-12")}
            containerRef={workspaceRef}
            onFocus={() => bringToFront("tab-12")}
            onMoveResize={handleMoveResize}
            onMinimize={() => minimizeTab("tab-12")}
            onToggleMaximize={() => toggleMaximizeTab("tab-12")}
            onClose={() => closeTab("tab-12")}
          >
            <TravelLogsPage onFocusWindow={() => bringToFront("tab-12")} />
          </TempleFloatingWindow>

          {OS_GAMES.map((game) => (
            <TempleFloatingWindow
              key={game.tabId}
              tabId={game.tabId}
              title={game.title}
              pathText={`C:/Home/Games/${game.id}.BIN`}
              noPadding
              zIndex={activeZ[game.tabId] ?? 2}
              isVisible={
                Boolean(openTabs[game.tabId]) && !minimizedTabs[game.tabId]
              }
              isMaximized={Boolean(maximizedTabs[game.tabId])}
              bounds={windowBounds[game.tabId] ?? getInitialBounds(game.tabId)}
              containerRef={workspaceRef}
              onFocus={() => bringToFront(game.tabId)}
              onMoveResize={handleMoveResize}
              onMinimize={() => minimizeTab(game.tabId)}
              onToggleMaximize={() => toggleMaximizeTab(game.tabId)}
              onClose={() => closeTab(game.tabId)}
            >
              {openTabs[game.tabId] ? (
                <GameEmbed
                  game={game}
                  isInteracting={isInteractingTab}
                  isPoweredOff={isPoweredOff}
                  onFocusWindow={() => bringToFront(game.tabId)}
                />
              ) : null}
            </TempleFloatingWindow>
          ))}

          {SOCIAL_TABS.map(({ id, platform }) => (
            <TempleFloatingWindow
              key={id}
              tabId={id}
              title={platform.toUpperCase()}
              pathText={`C:/Net/${platform}.HTML`}
              noPadding
              zIndex={activeZ[id] ?? 2}
              isVisible={Boolean(openTabs[id]) && !minimizedTabs[id]}
              isMaximized={Boolean(maximizedTabs[id])}
              bounds={windowBounds[id] ?? getInitialBounds(id)}
              containerRef={workspaceRef}
              onFocus={() => bringToFront(id)}
              onMoveResize={handleMoveResize}
              onMinimize={() => minimizeTab(id)}
              onToggleMaximize={() => toggleMaximizeTab(id)}
              onClose={() => closeTab(id)}
            >
              {openTabs[id] ? (
                <SocialEmbed
                  platform={platform}
                  isInteracting={isInteractingTab}
                />
              ) : null}
            </TempleFloatingWindow>
          ))}

          {/* ScamPopups in the same window stacking plane */}
          <ScamPopups
            isActive={!isBooting && !isPoweredOff && !scamsDisabled}
            isPaused={
              isInteractionDisabled ||
              isGuitarGameActive ||
              OS_GAMES.some(
                (game) =>
                  Boolean(openTabs[game.tabId]) && !minimizedTabs[game.tabId]
              )
            }
            onOpenTab={openTempleTabWindow}
            allocateNextZ={allocateNextZ}
            overlayPortalTarget={screenEl}
          />
        </div>

        {/* Centered Dismissible Splash Modal (Image 1 centerpiece) */}
        {showSplash && !isBooting && (
          <TempleSplashModal onClose={() => setShowSplash(false)} />
        )}
      </div>

      {/* Expanded Preview File Modal */}
      {!isPoweredOff && expandedPreviewFile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={expandedPreviewFile.name}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => setExpandedPreviewFile(null)}
          className="absolute inset-0 z-[8500] bg-black/70 flex items-center justify-center p-[4%]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-[88%] h-[86%] max-w-[960px] border-2 border-[#0000cc] p-[2px] bg-[#ffffff] shadow-[8px_8px_0_rgba(0,0,0,0.6)] flex flex-col"
          >
            <div className="flex-1 flex flex-col min-h-0 border border-[#0000cc]">
              <div className="bg-[#0000cc] text-[#ffff55] px-3 py-1 flex items-center justify-between gap-3 shrink-0">
                <span className="text-[12px] font-bold truncate">
                  {expandedPreviewFile.name}
                </span>
                <button
                  type="button"
                  onClick={() => setExpandedPreviewFile(null)}
                  className="bg-[#ffffff] hover:bg-[#cc0000] hover:text-[#ffffff] text-[#cc0000] px-2 py-0.5 text-[11px] font-black cursor-pointer shrink-0"
                >
                  [X] CLOSE
                </button>
              </div>
              <div className="flex-1 min-h-0 p-3 bg-[#111111] flex items-center justify-center overflow-hidden">
                <img
                  src={expandedPreviewFile.src}
                  alt={expandedPreviewFile.name}
                  draggable={false}
                  className="w-full h-full object-contain select-none"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
