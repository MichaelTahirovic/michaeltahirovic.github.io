"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useRouter } from "next/navigation";
import BootScreen from "@/app/_computerScreen/components/bootScreen";
import WelcomePopup from "@/app/_computerScreen/components/welcomePopup";
import AboutMePage from "@/app/_computerScreen/tabs/aboutMe";
import ProjectsPage from "@/app/_computerScreen/tabs/projects";
import EmploymentPage from "@/app/_computerScreen/tabs/employment";
import EducationPage from "@/app/_computerScreen/tabs/education";
import NotesPage from "@/app/_computerScreen/tabs/notes";
import ConsolePage from "@/app/_computerScreen/tabs/console";
import FileExplorer, {
  RECYCLE_BIN_DIRECTORY,
  type FileExplorerNavCommand,
} from "@/app/_computerScreen/tabs/fileExplorer";
import { PLAYLIST } from "@/app/_computerScreen/tabs/recordPlayer";
import SocialEmbed, { type SocialPlatform } from "@/app/_computerScreen/tabs/socialEmbed";
import {
  playRetroUiSound,
  preloadRetroUiSound,
  stopRetroSpeakerImmediately,
} from "@/app/_computerScreen/utils/retroSpeakerAudio";

const WELCOME_SESSION_KEY = "mtos_welcome_seen_v1";
const IS_DEV = process.env.NODE_ENV === "development";
const COMPUTER_CLICK_SFX_SRC = "/soundEffects/finntastico-old-computer-click-152513.mp3";
const WHEEL_STEP_DEG = 28;

type ScreenId =
  | "home"
  | "about"
  | "projects"
  | "employment"
  | "education"
  | "music"
  | "now-playing"
  | "notes"
  | "console"
  | "recycle"
  | "socials"
  | "social-instagram"
  | "social-linkedin"
  | "social-github";

type WelcomeStage = "pending" | "showing" | "fading-out" | "done";

interface ScreenEntry {
  id: ScreenId;
  selectedIndex: number;
}

type MenuAction =
  | { type: "screen"; screen: ScreenId }
  | { type: "route"; href: string }
  | { type: "toggle-shuffle" }
  | { type: "toggle-loop" }
  | { type: "track"; index: number };

interface IpodMenuItem {
  id: string;
  label: string;
  subtitle?: string;
  badgeColor?: string;
  action: MenuAction;
}

const SCREEN_TITLES: Record<ScreenId, string> = {
  home: "MTOS iPod",
  about: "About Me",
  projects: "Projects",
  employment: "Employment",
  education: "Education",
  music: "Music",
  "now-playing": "Now Playing",
  notes: "Notes",
  console: "Console",
  recycle: "Recycle Bin",
  socials: "Socials",
  "social-instagram": "Instagram",
  "social-linkedin": "LinkedIn",
  "social-github": "GitHub",
};

const TAB_TO_SCREEN: Record<string, ScreenId> = {
  "tab-1": "about",
  "tab-2": "projects",
  "tab-3": "employment",
  "tab-4": "education",
  "tab-5": "console",
  "tab-6": "music",
  "tab-7": "notes",
  "tab-8": "recycle",
  "tab-instagram": "social-instagram",
  "tab-linkedin": "social-linkedin",
  "tab-github": "social-github",
};

const MENU_SCREENS = new Set<ScreenId>(["home", "music", "socials"]);

function formatClockTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function pickRandomTrackIndex(excludeIndex: number, length: number): number {
  if (length <= 1) return 0;
  const candidates: number[] = [];
  for (let i = 0; i < length; i++) {
    if (i !== excludeIndex) candidates.push(i);
  }
  return candidates[Math.floor(Math.random() * candidates.length)];
}

/** Synthesizes the crisp mechanical click-wheel tick heard on classic 2000s iPods. */
function playWheelTick(ctxRef: { current: AudioContext | null }) {
  try {
    const win = window as typeof globalThis & {
      webkitAudioContext?: typeof AudioContext;
    };
    const AudioCtx = win.AudioContext ?? win.webkitAudioContext;
    if (!AudioCtx) return;

    if (!ctxRef.current) {
      ctxRef.current = new AudioCtx();
    }
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1650, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.016);

    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.018);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.02);
  } catch {
    // Ignore audio context restriction errors
  }
}

function IpodBatteryIcon() {
  return (
    <div
      aria-label="Battery full"
      className="flex items-center shrink-0"
      title="Battery 100%"
    >
      <div className="w-[21px] h-[11px] border border-[#1f2937] bg-white p-[1px] flex items-center gap-[1px] rounded-[1px]">
        <span className="flex-1 h-full bg-gradient-to-b from-[#74e354] to-[#2ea61c]" />
        <span className="flex-1 h-full bg-gradient-to-b from-[#74e354] to-[#2ea61c]" />
        <span className="flex-1 h-full bg-gradient-to-b from-[#74e354] to-[#2ea61c]" />
      </div>
      <div className="w-[2px] h-[5px] bg-[#1f2937] rounded-r-[1px]" />
    </div>
  );
}

function AlbumVinylDisc({
  labelColor,
  isSpinning,
}: {
  labelColor: string;
  isSpinning: boolean;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={`w-16 h-16 drop-shadow-[0_4px_8px_rgba(0,0,0,0.4)] ${
        isSpinning ? "animate-[spin_6s_linear_infinite]" : ""
      }`}
    >
      <circle cx="50" cy="50" r="47" fill="#111317" stroke="#374151" strokeWidth="1.5" />
      <circle cx="50" cy="50" r="39" fill="none" stroke="#252932" strokeWidth="1" />
      <circle cx="50" cy="50" r="31" fill="none" stroke="#2d333f" strokeWidth="1" />
      <path
        d="M 50 9 A 41 41 0 0 1 82 24"
        fill="none"
        stroke="#6b7280"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.7"
      />
      <circle cx="50" cy="50" r="18" fill={labelColor} />
      <circle cx="50" cy="50" r="14" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
      <circle cx="50" cy="50" r="4" fill="#e5e7eb" stroke="#111827" strokeWidth="1" />
    </svg>
  );
}

export default function IpodMobile({
  onBeforeNavigate,
}: {
  onBeforeNavigate?: () => void;
}) {
  const router = useRouter();

  const [isBooting, setIsBooting] = useState(true);
  const [welcomeStage, setWelcomeStage] = useState<WelcomeStage>("pending");
  const welcomeDismissTimerRef = useRef<number | null>(null);
  const didStartStartupRef = useRef(false);

  const [navStack, setNavStack] = useState<ScreenEntry[]>([{ id: "home", selectedIndex: 0 }]);
  const currentEntry = navStack[navStack.length - 1] ?? { id: "home", selectedIndex: 0 };
  const currentScreen = currentEntry.id;

  const [clockLabel, setClockLabel] = useState("");
  const [fileExplorerNav, setFileExplorerNav] = useState<FileExplorerNavCommand | null>(null);
  const navNonceRef = useRef(1);

  // Audio / Music player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLooping, setIsLooping] = useState(true);
  const [isShuffled, setIsShuffled] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const shouldAutoPlayOnLoadRef = useRef(false);
  const playUnlockCleanupRef = useRef<(() => void) | null>(null);

  const activeTrack = PLAYLIST[trackIndex] ?? PLAYLIST[0];

  // Refs for wheel scrubbing & scrollable content
  const contentScrollRef = useRef<HTMLDivElement | null>(null);
  const activeMenuRowRef = useRef<HTMLButtonElement | null>(null);
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const tickCtxRef = useRef<AudioContext | null>(null);

  const isWheelPointerDownRef = useRef(false);
  const didScrubWheelRef = useRef(false);
  const lastAngleDegRef = useRef(0);
  const accumulatedDegRef = useRef(0);

  useEffect(() => {
    preloadRetroUiSound(COMPUTER_CLICK_SFX_SRC);

    const updateClock = () => {
      setClockLabel(
        new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
      );
    };
    const initTimer = window.setTimeout(updateClock, 0);
    const intervalId = window.setInterval(updateClock, 15_000);

    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(intervalId);
      if (welcomeDismissTimerRef.current !== null) {
        window.clearTimeout(welcomeDismissTimerRef.current);
      }
      playUnlockCleanupRef.current?.();
      playUnlockCleanupRef.current = null;
      if (tickCtxRef.current) {
        void tickCtxRef.current.close().catch(() => {});
        tickCtxRef.current = null;
      }
    };
  }, []);

  const attemptAudioPlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    void audio
      .play()
      .then(() => {
        setIsPlaying(true);
        playUnlockCleanupRef.current?.();
        playUnlockCleanupRef.current = null;
      })
      .catch(() => {
        setIsPlaying(false);
        if (playUnlockCleanupRef.current) return;

        const onUserGesture = () => {
          playUnlockCleanupRef.current?.();
          playUnlockCleanupRef.current = null;
          if (!audioRef.current) return;
          void audioRef.current
            .play()
            .then(() => setIsPlaying(true))
            .catch(() => {});
        };

        window.addEventListener("pointerdown", onUserGesture, { capture: true, once: true });
        window.addEventListener("keydown", onUserGesture, { capture: true, once: true });
        playUnlockCleanupRef.current = () => {
          window.removeEventListener("pointerdown", onUserGesture, { capture: true });
          window.removeEventListener("keydown", onUserGesture, { capture: true });
        };
      });
  }, []);

  // Post-boot startup sequence matching desktop: WelcomePopup on first visit of session, then ambient music
  useEffect(() => {
    if (isBooting || didStartStartupRef.current) return;
    if (welcomeStage === "showing" || welcomeStage === "fading-out") return;

    let seenInSession = false;
    if (!IS_DEV) {
      try {
        seenInSession = window.sessionStorage.getItem(WELCOME_SESSION_KEY) === "1";
      } catch {
        seenInSession = false;
      }
    }

    if (seenInSession || welcomeStage === "done") {
      const doneTimer = window.setTimeout(() => {
        didStartStartupRef.current = true;
        setWelcomeStage("done");
        attemptAudioPlay();
      }, 650);
      return () => window.clearTimeout(doneTimer);
    }

    const promptTimer = window.setTimeout(() => {
      setWelcomeStage("showing");
    }, 650);

    return () => window.clearTimeout(promptTimer);
  }, [isBooting, welcomeStage, attemptAudioPlay]);

  const markWelcomeSeen = () => {
    try {
      window.sessionStorage.setItem(WELCOME_SESSION_KEY, "1");
    } catch {
      // Ignore restricted storage errors
    }
  };

  const navigateToRoute = useCallback(
    (href: string) => {
      stopRetroSpeakerImmediately();
      onBeforeNavigate?.();
      if (audioRef.current) {
        try {
          audioRef.current.pause();
        } catch {
          // Ignore pause failure
        }
      }
      document.querySelectorAll("audio").forEach((el) => {
        try {
          el.pause();
        } catch {
          // Ignore pause failure
        }
      });
      setIsPlaying(false);
      router.push(href);
    },
    [onBeforeNavigate, router]
  );

  const handleWelcomeMainSite = () => {
    if (welcomeStage !== "showing") return;
    markWelcomeSeen();
    setWelcomeStage("fading-out");

    if (welcomeDismissTimerRef.current !== null) {
      window.clearTimeout(welcomeDismissTimerRef.current);
    }
    welcomeDismissTimerRef.current = window.setTimeout(() => {
      welcomeDismissTimerRef.current = null;
      didStartStartupRef.current = true;
      setWelcomeStage("done");
      attemptAudioPlay();
    }, 420);
  };

  const handleWelcomeProfessionalSite = () => {
    if (welcomeStage !== "showing") return;
    markWelcomeSeen();
    didStartStartupRef.current = true;
    setWelcomeStage("done");
    navigateToRoute("/professional");
  };

  // Push / pop iPod screens
  const pushScreen = useCallback((id: ScreenId) => {
    setNavStack((prev) => {
      const top = prev[prev.length - 1];
      if (top?.id === id) return prev;
      return [...prev, { id, selectedIndex: 0 }];
    });
  }, []);

  const goBack = useCallback(() => {
    setNavStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }, []);

  const openScreenByTabId = useCallback(
    (tabId: string) => {
      const target = TAB_TO_SCREEN[tabId];
      if (target) {
        pushScreen(target);
      }
    },
    [pushScreen]
  );

  const openSocialByTabId = useCallback(
    (tabId: string) => {
      const target = TAB_TO_SCREEN[tabId];
      if (target) {
        pushScreen(target);
      }
    },
    [pushScreen]
  );

  const openFileExplorerFromConsole = useCallback(
    (_tabId: string, pathIds: string[], previewFileId: string | null = null) => {
      navNonceRef.current += 1;
      setFileExplorerNav({
        pathIds,
        previewFileId,
        nonce: navNonceRef.current,
      });
      pushScreen("recycle");
    },
    [pushScreen]
  );

  // Audio playback controls
  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      attemptAudioPlay();
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }, [attemptAudioPlay]);

  const selectTrack = useCallback(
    (nextIndex: number, autoPlay = true) => {
      const safeIndex = ((nextIndex % PLAYLIST.length) + PLAYLIST.length) % PLAYLIST.length;
      shouldAutoPlayOnLoadRef.current = autoPlay;
      setTrackIndex(safeIndex);
      setCurrentTime(0);
      setDuration(0);
      if (safeIndex === trackIndex && audioRef.current) {
        audioRef.current.currentTime = 0;
        if (autoPlay) attemptAudioPlay();
      }
    },
    [trackIndex, attemptAudioPlay]
  );

  const handleNextTrack = useCallback(() => {
    const nextIdx = isShuffled
      ? pickRandomTrackIndex(trackIndex, PLAYLIST.length)
      : (trackIndex + 1) % PLAYLIST.length;
    selectTrack(nextIdx, true);
  }, [isShuffled, trackIndex, selectTrack]);

  const handlePrevTrack = useCallback(() => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    const prevIdx = isShuffled
      ? pickRandomTrackIndex(trackIndex, PLAYLIST.length)
      : (trackIndex - 1 + PLAYLIST.length) % PLAYLIST.length;
    selectTrack(prevIdx, true);
  }, [isShuffled, trackIndex, selectTrack]);

  const seekBySeconds = useCallback((deltaSec: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
    const clamped = Math.min(Math.max(0, audio.currentTime + deltaSec), audio.duration);
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  // Build iPod menus dynamically so Play/Shuffle/Loop labels stay up to date
  const currentMenuItems = useMemo<IpodMenuItem[]>(() => {
    if (currentScreen === "home") {
      return [
        { id: "about", label: "About Me", action: { type: "screen", screen: "about" } },
        { id: "projects", label: "Projects", action: { type: "screen", screen: "projects" } },
        { id: "employment", label: "Employment", action: { type: "screen", screen: "employment" } },
        { id: "education", label: "Education", action: { type: "screen", screen: "education" } },
        { id: "music", label: "Music", action: { type: "screen", screen: "music" } },
        { id: "now-playing", label: "Now Playing", action: { type: "screen", screen: "now-playing" } },
        { id: "notes", label: "Notes", action: { type: "screen", screen: "notes" } },
        { id: "console", label: "Console", action: { type: "screen", screen: "console" } },
        { id: "recycle", label: "Recycle Bin", action: { type: "screen", screen: "recycle" } },
        { id: "socials", label: "Socials", action: { type: "screen", screen: "socials" } },
        {
          id: "professional",
          label: "Professional Site",
          subtitle: "/professional",
          action: { type: "route", href: "/professional" },
        },
      ];
    }

    if (currentScreen === "music") {
      return [
        {
          id: "now-playing",
          label: "Now Playing",
          subtitle: activeTrack.title,
          action: { type: "screen", screen: "now-playing" },
        },
        {
          id: "shuffle",
          label: `Shuffle: ${isShuffled ? "On" : "Off"}`,
          action: { type: "toggle-shuffle" },
        },
        {
          id: "loop",
          label: `Repeat: ${isLooping ? "One" : "All"}`,
          action: { type: "toggle-loop" },
        },
        ...PLAYLIST.map((track, idx) => ({
          id: `track-${track.id}`,
          label: track.title,
          subtitle: track.artist,
          badgeColor: track.labelColor,
          action: { type: "track" as const, index: idx },
        })),
      ];
    }

    if (currentScreen === "socials") {
      return [
        {
          id: "ig",
          label: "Instagram",
          subtitle: "@sturdyphotos",
          action: { type: "screen", screen: "social-instagram" },
        },
        {
          id: "li",
          label: "LinkedIn",
          subtitle: "in/michaeltahirovic",
          action: { type: "screen", screen: "social-linkedin" },
        },
        {
          id: "gh",
          label: "GitHub",
          subtitle: "@MichaelTahirovic",
          action: { type: "screen", screen: "social-github" },
        },
      ];
    }

    return [];
  }, [currentScreen, activeTrack.title, isShuffled, isLooping]);

  const activateMenuItem = (item: IpodMenuItem) => {
    switch (item.action.type) {
      case "screen":
        pushScreen(item.action.screen);
        break;
      case "route":
        navigateToRoute(item.action.href);
        break;
      case "toggle-shuffle":
        setIsShuffled((prev) => !prev);
        break;
      case "toggle-loop":
        setIsLooping((prev) => !prev);
        break;
      case "track":
        selectTrack(item.action.index, true);
        pushScreen("now-playing");
        break;
    }
  };

  // Keep wheel-highlighted row visible when scrolling via Click Wheel
  useEffect(() => {
    if (!MENU_SCREENS.has(currentScreen)) return;
    activeMenuRowRef.current?.scrollIntoView({ block: "nearest" });
  }, [currentScreen, currentEntry.selectedIndex]);

  // Reset scroll offset on screen change
  useEffect(() => {
    if (contentScrollRef.current) {
      contentScrollRef.current.scrollTop = 0;
    }
  }, [currentScreen]);

  const moveSelection = useCallback(
    (delta: number) => {
      if (isBooting || welcomeStage === "showing" || welcomeStage === "fading-out") return;

      if (MENU_SCREENS.has(currentScreen)) {
        const count = currentMenuItems.length;
        if (count === 0) return;
        playWheelTick(tickCtxRef);
        setNavStack((prev) => {
          const next = [...prev];
          const top = next[next.length - 1];
          if (!top) return prev;
          const clamped = Math.min(Math.max(0, top.selectedIndex + delta), count - 1);
          next[next.length - 1] = { ...top, selectedIndex: clamped };
          return next;
        });
        return;
      }

      if (currentScreen === "now-playing") {
        playWheelTick(tickCtxRef);
        seekBySeconds(delta * 5);
        return;
      }

      const scroller = contentScrollRef.current;
      if (scroller) {
        playWheelTick(tickCtxRef);
        scroller.scrollBy({ top: delta * 64, behavior: "auto" });
      }
    },
    [
      isBooting,
      welcomeStage,
      currentScreen,
      currentMenuItems.length,
      seekBySeconds,
    ]
  );

  const handleCenterSelect = () => {
    if (isBooting || welcomeStage === "showing" || welcomeStage === "fading-out") return;
    playRetroUiSound(COMPUTER_CLICK_SFX_SRC, 0.45);

    if (MENU_SCREENS.has(currentScreen)) {
      const item = currentMenuItems[currentEntry.selectedIndex];
      if (item) activateMenuItem(item);
      return;
    }

    if (currentScreen === "now-playing") {
      togglePlayPause();
      return;
    }

    // On content screens (like Console / About / Projects), scrolling or playing audio stays convenient
    togglePlayPause();
  };

  // Click Wheel circular drag tracking
  const getWheelAngleDeg = (clientX: number, clientY: number): number | null => {
    const wheel = wheelRef.current;
    if (!wheel) return null;
    const rect = wheel.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI;
  };

  const handleWheelPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-wheel-center="true"]')) return;

    const angle = getWheelAngleDeg(e.clientX, e.clientY);
    if (angle === null) return;

    isWheelPointerDownRef.current = true;
    didScrubWheelRef.current = false;
    lastAngleDegRef.current = angle;
    accumulatedDegRef.current = 0;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer capture error
    }
  };

  const handleWheelPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isWheelPointerDownRef.current) return;
    const angle = getWheelAngleDeg(e.clientX, e.clientY);
    if (angle === null) return;

    let delta = angle - lastAngleDegRef.current;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;

    lastAngleDegRef.current = angle;
    accumulatedDegRef.current += delta;

    while (accumulatedDegRef.current >= WHEEL_STEP_DEG) {
      accumulatedDegRef.current -= WHEEL_STEP_DEG;
      didScrubWheelRef.current = true;
      moveSelection(1);
    }
    while (accumulatedDegRef.current <= -WHEEL_STEP_DEG) {
      accumulatedDegRef.current += WHEEL_STEP_DEG;
      didScrubWheelRef.current = true;
      moveSelection(-1);
    }
  };

  const handleWheelPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isWheelPointerDownRef.current) return;
    isWheelPointerDownRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if not captured
    }
    if (didScrubWheelRef.current) {
      window.setTimeout(() => {
        didScrubWheelRef.current = false;
      }, 0);
    }
  };

  const runWheelZoneButton = (action: () => void) => {
    if (didScrubWheelRef.current) return;
    if (isBooting || welcomeStage === "showing" || welcomeStage === "fading-out") return;
    playRetroUiSound(COMPUTER_CLICK_SFX_SRC, 0.4);
    action();
  };

  const selectedIdx = Math.min(
    Math.max(0, currentEntry.selectedIndex),
    Math.max(0, currentMenuItems.length - 1)
  );
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const remaining = Math.max(0, duration - currentTime);
  const isMenuScreen = MENU_SCREENS.has(currentScreen);
  const activeSocialPlatform: SocialPlatform | null =
    currentScreen === "social-instagram"
      ? "instagram"
      : currentScreen === "social-linkedin"
      ? "linkedin"
      : currentScreen === "social-github"
      ? "github"
      : null;

  return (
    <div className="h-[100dvh] w-screen overflow-hidden bg-gradient-to-b from-[#1f2937] to-[#0f172a] flex items-center justify-center sm:p-4 select-none os-font-tahoma">
      {/* Persistent Audio Player */}
      <audio
        ref={audioRef}
        src={activeTrack.src}
        preload="auto"
        loop={isLooping}
        onLoadedMetadata={() => {
          const audio = audioRef.current;
          if (!audio) return;
          setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
          if (shouldAutoPlayOnLoadRef.current) {
            shouldAutoPlayOnLoadRef.current = false;
            attemptAudioPlay();
          }
        }}
        onTimeUpdate={() => {
          const audio = audioRef.current;
          if (audio) setCurrentTime(audio.currentTime);
        }}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          if (!isLooping) {
            handleNextTrack();
          }
        }}
      />

      {/* 2000s Classic Silver / Pearl iPod Shell */}
      <div className="relative w-full h-full sm:max-w-[420px] sm:max-h-[820px] sm:rounded-[34px] bg-gradient-to-b from-[#f8f9fb] via-[#e6e9ef] to-[#cdd4df] border border-white/80 shadow-[0_24px_60px_rgba(0,0,0,0.6),inset_0_2px_4px_rgba(255,255,255,0.9),inset_0_-4px_10px_rgba(0,0,0,0.12)] flex flex-col justify-between p-3.5 pt-4 pb-5 gap-3">
        {/* ================= TOP HALF: GLOSSY BLACK BEZEL + LCD SCREEN ================= */}
        <div className="flex-[1.35] min-h-0 rounded-[12px] bg-[#0b0e14] p-1.5 border-2 border-[#374151] shadow-[inset_0_2px_8px_rgba(0,0,0,0.85),0_1px_0_rgba(255,255,255,0.8)] flex flex-col">
          <div className="relative flex-1 min-h-0 rounded-[6px] bg-white overflow-hidden flex flex-col border border-black">
            {/* Classic Aqua / Brushed Chrome Top Status Bar */}
            <header
              className="h-6 px-2 shrink-0 flex items-center justify-between gap-2 border-b border-[#94a3b8] text-[#0f172a]"
              style={{
                background:
                  "linear-gradient(180deg, #ffffff 0%, #e4e9f2 48%, #cfd7e6 52%, #e8ecf4 100%)",
              }}
            >
              <div className="flex items-center gap-1 min-w-[54px]">
                {navStack.length > 1 && (
                  <button
                    type="button"
                    onClick={() => runWheelZoneButton(goBack)}
                    aria-label="Back to previous menu"
                    className="text-[11px] font-bold text-[#1d4ed8] hover:underline cursor-pointer pr-1"
                  >
                    ‹ Back
                  </button>
                )}
                <span className="text-[10px] text-[#0f4ec8] font-bold" aria-hidden="true">
                  {isPlaying ? "▶" : "❚❚"}
                </span>
              </div>

              <span className="text-[12px] font-bold tracking-tight truncate text-center">
                {SCREEN_TITLES[currentScreen]}
              </span>

              <div className="flex items-center justify-end gap-1.5 min-w-[54px]">
                {clockLabel && (
                  <span className="text-[10px] font-semibold tabular-nums text-zinc-700">
                    {clockLabel}
                  </span>
                )}
                <IpodBatteryIcon />
              </div>
            </header>

            {/* LCD Screen Viewport */}
            <div className="relative flex-1 min-h-0 overflow-hidden bg-white">
              {isMenuScreen ? (
                <div className="flex flex-col h-full bg-white">
                  <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-[#eef1f6]">
                    {currentMenuItems.map((item, idx) => {
                      const isSelected = idx === selectedIdx;
                      const isPlayingThisTrack =
                        currentScreen === "music" && item.id === `track-${activeTrack.id}`;
                      return (
                        <button
                          key={item.id}
                          ref={isSelected ? activeMenuRowRef : null}
                          type="button"
                          onClick={() => {
                            playRetroUiSound(COMPUTER_CLICK_SFX_SRC, 0.4);
                            setNavStack((prev) => {
                              const next = [...prev];
                              const top = next[next.length - 1];
                              if (top) next[next.length - 1] = { ...top, selectedIndex: idx };
                              return next;
                            });
                            activateMenuItem(item);
                          }}
                          style={
                            isSelected
                              ? {
                                  background:
                                    "linear-gradient(180deg, #5da8ff 0%, #1c6ef2 100%)",
                                }
                              : undefined
                          }
                          className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                            isSelected ? "text-white" : "text-[#111827] hover:bg-[#eef4ff]"
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {item.badgeColor && (
                              <span
                                className="w-3 h-3 rounded-full shrink-0 border border-black/25"
                                style={{ backgroundColor: item.badgeColor }}
                                aria-hidden="true"
                              />
                            )}
                            <span className="text-[13px] font-semibold truncate">
                              {item.label}
                            </span>
                            {item.subtitle && (
                              <span
                                className={`text-[10px] truncate ${
                                  isSelected ? "text-blue-100" : "text-zinc-500"
                                }`}
                              >
                                {item.subtitle}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {isPlayingThisTrack && (
                              <span className="text-[10px] font-bold">
                                {isPlaying ? "🔊" : "❚❚"}
                              </span>
                            )}
                            <span
                              className={`text-sm font-bold leading-none ${
                                isSelected ? "text-white" : "text-zinc-400"
                              }`}
                              aria-hidden="true"
                            >
                              ›
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Mini Now Playing bar on the Home menu when a song is playing */}
                  {currentScreen === "home" && isPlaying && (
                    <button
                      type="button"
                      onClick={() => pushScreen("now-playing")}
                      className="shrink-0 w-full px-3 py-1.5 border-t border-[#cbd5e1] bg-gradient-to-b from-[#f1f5f9] to-[#e2e8f0] flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="text-[11px] font-bold text-[#0f4ec8] truncate">
                        ♪ {activeTrack.title} — {activeTrack.artist}
                      </span>
                      <span className="text-[11px] font-bold text-[#334155]">›</span>
                    </button>
                  )}
                </div>
              ) : currentScreen === "now-playing" ? (
                <div className="h-full flex flex-col justify-between p-3 bg-gradient-to-b from-[#ffffff] via-[#f8fafc] to-[#eef2f7] text-[#111827]">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-500">
                    <span>
                      {trackIndex + 1} of {PLAYLIST.length}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isShuffled && (
                        <span className="px-1.5 py-0.2 bg-[#e0f2fe] text-[#0369a1] border border-[#7dd3fc] rounded text-[10px]">
                          Shuffle
                        </span>
                      )}
                      <span className="px-1.5 py-0.2 bg-[#fef3c7] text-[#92400e] border border-[#fcd34d] rounded text-[10px]">
                        {isLooping ? "Repeat 1" : "Repeat All"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 my-auto">
                    {/* Glossy iPod Album Art Box */}
                    <div
                      className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-[4px] border border-black/25 shadow-[0_6px_14px_rgba(0,0,0,0.22)] flex items-center justify-center relative overflow-hidden"
                      style={{
                        background: `linear-gradient(135deg, ${activeTrack.labelColor} 0%, #0f172a 100%)`,
                      }}
                    >
                      <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/30 to-transparent pointer-events-none" />
                      <AlbumVinylDisc
                        labelColor={activeTrack.labelColor}
                        isSpinning={isPlaying}
                      />
                    </div>

                    <div className="flex-1 min-w-0 space-y-1">
                      <h2 className="text-sm sm:text-base font-bold text-[#0f172a] leading-tight line-clamp-2">
                        {activeTrack.title}
                      </h2>
                      <p className="text-xs font-semibold text-zinc-600 truncate">
                        {activeTrack.artist}
                      </p>
                      <span className="inline-block text-[10px] font-mono px-1.5 py-0.5 bg-zinc-200/80 text-zinc-700 rounded">
                        {activeTrack.tag}
                      </span>
                    </div>
                  </div>

                  {/* Classic Aqua Scrubber & Controls Hint */}
                  <div className="space-y-1.5">
                    <div
                      onClick={(e) => {
                        const audio = audioRef.current;
                        if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) {
                          return;
                        }
                        const rect = e.currentTarget.getBoundingClientRect();
                        const ratio = Math.min(
                          Math.max(0, (e.clientX - rect.left) / rect.width),
                          1
                        );
                        const nextTime = ratio * audio.duration;
                        audio.currentTime = nextTime;
                        setCurrentTime(nextTime);
                      }}
                      role="slider"
                      aria-label="Track progress"
                      aria-valuemin={0}
                      aria-valuemax={Math.round(duration)}
                      aria-valuenow={Math.round(currentTime)}
                      tabIndex={0}
                      className="relative h-3 w-full bg-[#e2e8f0] border border-[#94a3b8] rounded-full overflow-hidden shadow-[inset_0_1px_2px_rgba(0,0,0,0.2)] cursor-pointer"
                    >
                      <div
                        className="h-full transition-[width] duration-150"
                        style={{
                          width: `${progressPct}%`,
                          background:
                            "linear-gradient(180deg, #7cc4ff 0%, #2b86f5 48%, #1065d8 52%, #4aa6ff 100%)",
                        }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-mono text-zinc-600 tabular-nums">
                      <span>{formatClockTime(currentTime)}</span>
                      <span className="text-[10px] font-sans text-zinc-500">
                        {isPlaying ? "Click wheel to scrub • ⏯ Pause" : "Paused • ⏯ Play"}
                      </span>
                      <span>-{formatClockTime(remaining)}</span>
                    </div>
                  </div>
                </div>
              ) : activeSocialPlatform ? (
                <div className="h-full overflow-hidden flex flex-col">
                  <SocialEmbed platform={activeSocialPlatform} isInteracting={false} />
                </div>
              ) : currentScreen === "console" ? (
                <div ref={contentScrollRef} className="h-full overflow-y-auto overflow-x-hidden">
                  <ConsolePage
                    isVisible
                    onOpenTab={openScreenByTabId}
                    onOpenSocialTab={openSocialByTabId}
                    onOpenFileExplorer={openFileExplorerFromConsole}
                    onNavigate={navigateToRoute}
                    onFocusWindow={() => {}}
                    onClose={goBack}
                  />
                </div>
              ) : currentScreen === "notes" ? (
                <div ref={contentScrollRef} className="h-full overflow-y-auto overflow-x-hidden">
                  <NotesPage isOpen />
                </div>
              ) : (
                <div
                  ref={contentScrollRef}
                  className="h-full overflow-y-auto overflow-x-hidden scrollbar-retro bg-[#ece9d8] p-1.5"
                >
                  {currentScreen === "about" && (
                    <AboutMePage onOpenSocialTab={openSocialByTabId} />
                  )}
                  {currentScreen === "projects" && <ProjectsPage />}
                  {currentScreen === "employment" && <EmploymentPage />}
                  {currentScreen === "education" && <EducationPage />}
                  {currentScreen === "recycle" && (
                    <FileExplorer
                      root={RECYCLE_BIN_DIRECTORY}
                      isOpen
                      externalNav={fileExplorerNav}
                      onOpenTab={openScreenByTabId}
                      onNavigate={navigateToRoute}
                    />
                  )}
                </div>
              )}

              {(welcomeStage === "showing" || welcomeStage === "fading-out") && (
                <WelcomePopup
                  isFadingOut={welcomeStage === "fading-out"}
                  onChooseMain={handleWelcomeMainSite}
                  onChooseProfessional={handleWelcomeProfessionalSite}
                />
              )}

              <BootScreen
                onBootActiveChange={setIsBooting}
                hideGlobalCursor={false}
              />
            </div>
          </div>
        </div>

        {/* ================= BOTTOM HALF: INTERACTIVE CLICK WHEEL ================= */}
        <div className="shrink-0 flex flex-col items-center justify-center py-1">
          <div
            ref={wheelRef}
            onPointerDown={handleWheelPointerDown}
            onPointerMove={handleWheelPointerMove}
            onPointerUp={handleWheelPointerUp}
            onPointerCancel={handleWheelPointerUp}
            className="relative touch-none w-[min(220px,31dvh)] h-[min(220px,31dvh)] rounded-full bg-gradient-to-b from-[#ffffff] via-[#f1f3f6] to-[#dde1e8] border border-[#b6becb] shadow-[0_8px_20px_rgba(0,0,0,0.18),inset_0_2px_4px_rgba(255,255,255,0.95),inset_0_-2px_6px_rgba(0,0,0,0.08)] flex items-center justify-center"
          >
            {/* MENU (Top) */}
            <button
              type="button"
              onClick={() => runWheelZoneButton(goBack)}
              aria-label="Menu / Back"
              className="absolute top-2.5 left-1/2 -translate-x-1/2 px-3 py-1 text-[11px] font-bold tracking-widest text-[#6b7280] hover:text-[#111827] active:scale-95 cursor-pointer"
            >
              MENU
            </button>

            {/* NEXT / FAST-FORWARD (Right) */}
            <button
              type="button"
              onClick={() => runWheelZoneButton(handleNextTrack)}
              aria-label="Next track"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-2 text-xs font-bold text-[#6b7280] hover:text-[#111827] active:scale-95 cursor-pointer"
            >
              ▶▶❚
            </button>

            {/* PREV / REWIND (Left) */}
            <button
              type="button"
              onClick={() => runWheelZoneButton(handlePrevTrack)}
              aria-label="Previous track"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 p-2 text-xs font-bold text-[#6b7280] hover:text-[#111827] active:scale-95 cursor-pointer"
            >
              ❚◀◀
            </button>

            {/* PLAY / PAUSE (Bottom) */}
            <button
              type="button"
              onClick={() => runWheelZoneButton(togglePlayPause)}
              aria-label="Play or Pause"
              className="absolute bottom-2.5 left-1/2 -translate-x-1/2 px-3 py-1 text-[11px] font-bold text-[#6b7280] hover:text-[#111827] active:scale-95 cursor-pointer"
            >
              ▶❚❚
            </button>

            {/* Center Select Button */}
            <button
              type="button"
              data-wheel-center="true"
              onClick={handleCenterSelect}
              aria-label="Select"
              className="w-[37%] h-[37%] rounded-full bg-gradient-to-b from-[#d8dde6] via-[#eceff4] to-[#f9fafb] border border-[#b4bcc8] shadow-[inset_0_2px_5px_rgba(0,0,0,0.16),0_1px_1px_rgba(255,255,255,0.9)] active:scale-95 transition-transform cursor-pointer"
            />
          </div>

          <span className="mt-1.5 text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
            MTOS iPod • Slide wheel to scroll • Tap to open
          </span>
        </div>
      </div>
    </div>
  );
}
