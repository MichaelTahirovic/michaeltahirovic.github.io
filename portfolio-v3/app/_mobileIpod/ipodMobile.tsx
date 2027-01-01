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
import {
  APPLE_MUSIC_PLAYLISTS,
  DEFAULT_HIDDEN_TRACKS,
  PLAYLIST,
  type Track,
} from "@/app/_computerScreen/tabs/recordPlayer";
import {
  unlockHiddenMusic,
  useHiddenMusicUnlocked,
} from "@/app/_computerScreen/utils/hiddenMusicStore";
import {
  playRetroUiSound,
  preloadRetroUiSound,
  stopRetroSpeakerImmediately,
} from "@/app/_computerScreen/utils/retroSpeakerAudio";
import IpodAboutView, { type IpodSocialPlatform } from "./ipodAboutView";
import IpodCatRunner from "./ipodCatRunner";
import IpodCrossyRoad from "./ipodCrossyRoad";
import IpodEducationView from "./ipodEducationView";
import IpodEmploymentView from "./ipodEmploymentView";
import type { IpodGameAction, IpodGameHandle } from "./ipodGamesTypes";
import IpodProjectsView from "./ipodProjectsView";
import IpodShareView from "./ipodShareView";
import IpodSocialsView from "./ipodSocialsView";
import IpodTravelLogsView, {
  type IpodTravelLogsHandle,
} from "./ipodTravelLogsView";
import {
  AlbumVinylDisc,
  IPOD_BTN,
  IPOD_FONT_FAMILY,
  IpodBatteryIcon,
  IpodWelcomeSheet,
} from "./ipodUi";

const WELCOME_SESSION_KEY = "mtos_welcome_seen_v1";
const IS_DEV = process.env.NODE_ENV === "development";
const COMPUTER_CLICK_SFX_SRC = "/soundEffects/finntastico-old-computer-click-152513.mp3";
const COIN_UNLOCK_SFX_SRC = "/soundEffects/krnbeatz-8-bit-retro-coin-584191.mp3";
const WHEEL_STEP_DEG = 28;
const MENU_BACK_DELAY_MS = 550;
const CODE_IDLE_RESET_MS = 3500;

type CodeInput = "up" | "down" | "left" | "right" | "enter";

const KONAMI_SEQUENCE: readonly CodeInput[] = [
  "up",
  "up",
  "down",
  "down",
  "left",
  "right",
  "left",
  "right",
  "enter",
];

const KONAMI_SYMBOLS: readonly string[] = ["↑", "↑", "↓", "↓", "←", "→", "←", "→", "↵"];

type ScreenId =
  | "home"
  | "about"
  | "projects"
  | "employment"
  | "education"
  | "travel-logs"
  | "music"
  | "more-music"
  | "now-playing"
  | "games"
  | "game-crossy"
  | "game-catrunner"
  | "share"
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
  | { type: "external"; href: string }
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
  home: "mPod",
  about: "About Me",
  projects: "Projects",
  employment: "Employment",
  education: "Education",
  "travel-logs": "Travel Logs",
  music: "Music",
  "more-music": "More Music",
  "now-playing": "Now Playing",
  games: "Games",
  "game-crossy": "MTOS Crossy",
  "game-catrunner": "CatRunner",
  share: "Share Link",
  socials: "Socials",
  "social-instagram": "Instagram",
  "social-linkedin": "LinkedIn",
  "social-github": "GitHub",
};

const MENU_SCREENS = new Set<ScreenId>(["home", "music", "more-music", "games", "socials"]);
const GAME_SCREENS = new Set<ScreenId>(["game-crossy", "game-catrunner"]);
const MUSIC_CODE_SCREENS = new Set<ScreenId>(["music", "now-playing"]);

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

    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.018);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.02);
  } catch {
    // Ignore audio context restriction errors
  }
}

export default function IpodMobile({
  onBeforeNavigate,
  holdStartup = false,
}: {
  onBeforeNavigate?: () => void;
  holdStartup?: boolean;
}) {
  const router = useRouter();
  const isHiddenMusicUnlocked = useHiddenMusicUnlocked();

  const [navStack, setNavStack] = useState<ScreenEntry[]>([
    { id: "home", selectedIndex: 0 },
  ]);
  const [isBooting, setIsBooting] = useState(true);
  const [welcomeStage, setWelcomeStage] = useState<WelcomeStage>("pending");
  const [clockLabel, setClockLabel] = useState<string>("");

  // Persistent Audio / Hidden Music State
  const [apiHiddenTracks, setApiHiddenTracks] = useState<Track[]>([]);
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isShuffled, setIsShuffled] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // Hidden music Konami-style code state
  const [codeStep, setCodeStep] = useState(0);
  const [showUnlockToast, setShowUnlockToast] = useState(false);

  const visiblePlaylist = useMemo<Track[]>(() => {
    if (!isHiddenMusicUnlocked) return [...PLAYLIST];
    const baseIds = new Set(PLAYLIST.map((t) => t.id));
    const merged: Track[] = [...PLAYLIST];
    const extraSource =
      apiHiddenTracks.length > 0 ? apiHiddenTracks : [...DEFAULT_HIDDEN_TRACKS];
    for (const track of extraSource) {
      if (!baseIds.has(track.id) && !merged.some((m) => m.id === track.id)) {
        merged.push(track);
      }
    }
    return merged;
  }, [isHiddenMusicUnlocked, apiHiddenTracks]);

  const safeTrackIndex = Math.min(trackIndex, Math.max(0, visiblePlaylist.length - 1));
  const activeTrack = visiblePlaylist[safeTrackIndex] ?? PLAYLIST[0];
  const currentEntry = navStack[navStack.length - 1] ?? { id: "home", selectedIndex: 0 };
  const currentScreen = currentEntry.id;

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const shouldAutoPlayOnLoadRef = useRef(false);
  const didStartStartupRef = useRef(false);
  const welcomeDismissTimerRef = useRef<number | null>(null);
  const playUnlockCleanupRef = useRef<(() => void) | null>(null);
  const contentScrollRef = useRef<HTMLDivElement | null>(null);
  const activeMenuRowRef = useRef<HTMLElement | null>(null);
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const tickCtxRef = useRef<AudioContext | null>(null);

  const pendingMenuBackTimerRef = useRef<number | null>(null);
  const codeIdleTimerRef = useRef<number | null>(null);
  const unlockToastTimerRef = useRef<number | null>(null);
  const codeStepRef = useRef(0);
  const gameRef = useRef<IpodGameHandle | null>(null);
  const travelLogsRef = useRef<IpodTravelLogsHandle | null>(null);
  const wasPlayingBeforeGameRef = useRef(false);
  const isGameScreen = GAME_SCREENS.has(currentScreen);

  const isWheelPointerDownRef = useRef(false);
  const didScrubWheelRef = useRef(false);
  const lastAngleDegRef = useRef(0);
  const accumulatedDegRef = useRef(0);

  useEffect(() => {
    codeStepRef.current = codeStep;
  }, [codeStep]);

  const clearPendingMenuBack = useCallback(() => {
    if (pendingMenuBackTimerRef.current !== null) {
      window.clearTimeout(pendingMenuBackTimerRef.current);
      pendingMenuBackTimerRef.current = null;
    }
  }, []);

  const clearCodeIdleTimer = useCallback(() => {
    if (codeIdleTimerRef.current !== null) {
      window.clearTimeout(codeIdleTimerRef.current);
      codeIdleTimerRef.current = null;
    }
  }, []);

  const resetCodeProgress = useCallback(() => {
    clearCodeIdleTimer();
    codeStepRef.current = 0;
    setCodeStep(0);
  }, [clearCodeIdleTimer]);

  const scheduleCodeIdleReset = useCallback(() => {
    clearCodeIdleTimer();
    codeIdleTimerRef.current = window.setTimeout(() => {
      codeIdleTimerRef.current = null;
      codeStepRef.current = 0;
      setCodeStep(0);
    }, CODE_IDLE_RESET_MS);
  }, [clearCodeIdleTimer]);

  // Fetch any additional hidden tracks from /api/hidden-music once unlocked
  useEffect(() => {
    if (!isHiddenMusicUnlocked) return;
    let cancelled = false;
    fetch("/api/hidden-music", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { tracks?: Track[] } | null) => {
        if (cancelled || !data || !Array.isArray(data.tracks)) return;
        setApiHiddenTracks(data.tracks);
      })
      .catch(() => {
        // Keep DEFAULT_HIDDEN_TRACKS fallback
      });
    return () => {
      cancelled = true;
    };
  }, [isHiddenMusicUnlocked]);

  useEffect(() => {
    preloadRetroUiSound(COMPUTER_CLICK_SFX_SRC);
    preloadRetroUiSound(COIN_UNLOCK_SFX_SRC);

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
      clearPendingMenuBack();
      clearCodeIdleTimer();
      if (unlockToastTimerRef.current !== null) {
        window.clearTimeout(unlockToastTimerRef.current);
      }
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
  }, [clearPendingMenuBack, clearCodeIdleTimer]);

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

        window.addEventListener("pointerdown", onUserGesture, {
          capture: true,
          once: true,
        });
        window.addEventListener("keydown", onUserGesture, {
          capture: true,
          once: true,
        });
        playUnlockCleanupRef.current = () => {
          window.removeEventListener("pointerdown", onUserGesture, { capture: true });
          window.removeEventListener("keydown", onUserGesture, { capture: true });
        };
      });
  }, []);

  // Post-boot startup sequence: iPod WelcomeSheet on first session visit, then ambient music
  useEffect(() => {
    if (holdStartup || isBooting || didStartStartupRef.current) return;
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
  }, [holdStartup, isBooting, welcomeStage, attemptAudioPlay]);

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
    }, 340);
  };

  const handleWelcomeProfessionalSite = () => {
    if (welcomeStage !== "showing") return;
    markWelcomeSeen();
    didStartStartupRef.current = true;
    setWelcomeStage("done");
    navigateToRoute("/professional");
  };

  const pushScreen = useCallback(
    (id: ScreenId) => {
      clearPendingMenuBack();
      resetCodeProgress();
      if (GAME_SCREENS.has(id) && !GAME_SCREENS.has(currentScreen)) {
        const audio = audioRef.current;
        const playingNow = Boolean(audio && !audio.paused);
        wasPlayingBeforeGameRef.current = playingNow;
        if (playingNow && audio) {
          audio.pause();
          setIsPlaying(false);
        }
      }
      setNavStack((prev) => {
        const top = prev[prev.length - 1];
        if (top?.id === id) return prev;
        return [...prev, { id, selectedIndex: 0 }];
      });
    },
    [clearPendingMenuBack, resetCodeProgress, currentScreen]
  );

  const goBack = useCallback(() => {
    clearPendingMenuBack();
    resetCodeProgress();
    if (currentScreen === "travel-logs" && travelLogsRef.current?.hasOpenSheet()) {
      travelLogsRef.current.closeSheet();
      return;
    }
    setNavStack((prev) => {
      if (prev.length <= 1) return prev;
      const leaving = prev[prev.length - 1]?.id;
      const nextStack = prev.slice(0, -1);
      const entering = nextStack[nextStack.length - 1]?.id;
      if (leaving && GAME_SCREENS.has(leaving) && (!entering || !GAME_SCREENS.has(entering))) {
        if (wasPlayingBeforeGameRef.current) {
          wasPlayingBeforeGameRef.current = false;
          window.setTimeout(() => {
            attemptAudioPlay();
          }, 80);
        }
      }
      return nextStack;
    });
  }, [clearPendingMenuBack, resetCodeProgress, currentScreen, attemptAudioPlay]);

  const handleOpenSocial = useCallback(
    (platform: IpodSocialPlatform) => {
      pushScreen(`social-${platform}`);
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
      const len = visiblePlaylist.length;
      const safeIndex = ((nextIndex % len) + len) % len;
      shouldAutoPlayOnLoadRef.current = autoPlay;
      setTrackIndex(safeIndex);
      setCurrentTime(0);
      setDuration(0);
      if (safeIndex === safeTrackIndex && audioRef.current) {
        audioRef.current.currentTime = 0;
        if (autoPlay) attemptAudioPlay();
      }
    },
    [visiblePlaylist.length, safeTrackIndex, attemptAudioPlay]
  );

  const handleNextTrack = useCallback(() => {
    const nextIdx = isShuffled
      ? pickRandomTrackIndex(safeTrackIndex, visiblePlaylist.length)
      : (safeTrackIndex + 1) % visiblePlaylist.length;
    selectTrack(nextIdx, true);
  }, [isShuffled, safeTrackIndex, visiblePlaylist.length, selectTrack]);

  const handlePrevTrack = useCallback(() => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    const prevIdx = isShuffled
      ? pickRandomTrackIndex(safeTrackIndex, visiblePlaylist.length)
      : (safeTrackIndex - 1 + visiblePlaylist.length) % visiblePlaylist.length;
    selectTrack(prevIdx, true);
  }, [isShuffled, safeTrackIndex, visiblePlaylist.length, selectTrack]);

  const seekBySeconds = useCallback((deltaSec: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
    const clamped = Math.min(Math.max(0, audio.currentTime + deltaSec), audio.duration);
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const triggerHiddenMusicUnlock = useCallback(() => {
    resetCodeProgress();
    clearPendingMenuBack();
    unlockHiddenMusic();
    playRetroUiSound(COIN_UNLOCK_SFX_SRC, 0.75);
    setShowUnlockToast(true);
    if (unlockToastTimerRef.current !== null) {
      window.clearTimeout(unlockToastTimerRef.current);
    }
    unlockToastTimerRef.current = window.setTimeout(() => {
      unlockToastTimerRef.current = null;
      setShowUnlockToast(false);
    }, 2600);
  }, [resetCodeProgress, clearPendingMenuBack]);

  // Essential-only menus
  const currentMenuItems = useMemo<IpodMenuItem[]>(() => {
    if (currentScreen === "home") {
      return [
        { id: "about", label: "About Me", action: { type: "screen", screen: "about" } },
        { id: "projects", label: "Projects", action: { type: "screen", screen: "projects" } },
        {
          id: "employment",
          label: "Employment",
          action: { type: "screen", screen: "employment" },
        },
        {
          id: "education",
          label: "Education",
          action: { type: "screen", screen: "education" },
        },
        {
          id: "travel-logs",
          label: "Travel Logs",
          subtitle: "4 Places",
          action: { type: "screen", screen: "travel-logs" },
        },
        { id: "music", label: "Music", action: { type: "screen", screen: "music" } },
        {
          id: "now-playing",
          label: "Now Playing",
          subtitle: activeTrack.title,
          action: { type: "screen", screen: "now-playing" },
        },
        { id: "games", label: "Games", action: { type: "screen", screen: "games" } },
        { id: "socials", label: "Socials", action: { type: "screen", screen: "socials" } },
        { id: "share", label: "Share Link", action: { type: "screen", screen: "share" } },
        {
          id: "professional",
          label: "Professional",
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
        ...visiblePlaylist.map((track, idx) => ({
          id: `track-${track.id}`,
          label: track.title,
          subtitle: track.artist,
          badgeColor: track.labelColor,
          action: { type: "track" as const, index: idx },
        })),
      ];
    }

    if (currentScreen === "more-music") {
      return APPLE_MUSIC_PLAYLISTS.map((playlist) => ({
        id: `playlist-${playlist.id}`,
        label: playlist.title,
        subtitle: "Apple Music",
        badgeColor: playlist.accentColor,
        action: { type: "external" as const, href: playlist.href },
      }));
    }

    if (currentScreen === "games") {
      return [
        {
          id: "game-crossy",
          label: "MTOS Crossy",
          subtitle: "Mobile Exclusive",
          action: { type: "screen", screen: "game-crossy" },
        },
        {
          id: "game-catrunner",
          label: "CatRunner",
          subtitle: "Whiskers Rush 3D",
          action: { type: "screen", screen: "game-catrunner" },
        },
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
  }, [currentScreen, activeTrack.title, isShuffled, isLooping, visiblePlaylist]);

  const activateMenuItem = useCallback(
    (item: IpodMenuItem) => {
      switch (item.action.type) {
        case "screen":
          pushScreen(item.action.screen);
          break;
        case "route":
          navigateToRoute(item.action.href);
          break;
        case "external":
          window.open(item.action.href, "_blank", "noopener,noreferrer");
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
    },
    [pushScreen, navigateToRoute, selectTrack]
  );

  useEffect(() => {
    if (!MENU_SCREENS.has(currentScreen)) return;
    activeMenuRowRef.current?.scrollIntoView({ block: "nearest" });
  }, [currentScreen, currentEntry.selectedIndex]);

  useEffect(() => {
    if (contentScrollRef.current) {
      contentScrollRef.current.scrollTop = 0;
    }
  }, [currentScreen]);

  const moveSelection = useCallback(
    (delta: number) => {
      if (holdStartup || isBooting || welcomeStage === "showing" || welcomeStage === "fading-out") {
        return;
      }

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

      if (currentScreen === "travel-logs") {
        playWheelTick(tickCtxRef);
        travelLogsRef.current?.handleWheelDelta(delta);
        return;
      }

      const scroller = contentScrollRef.current;
      if (scroller) {
        playWheelTick(tickCtxRef);
        scroller.scrollBy({ top: delta * 64, behavior: "auto" });
      }
    },
    [holdStartup, isBooting, welcomeStage, currentScreen, currentMenuItems.length, seekBySeconds]
  );

  const handleDefaultCenterSelect = useCallback(() => {
    if (MENU_SCREENS.has(currentScreen)) {
      const item = currentMenuItems[currentEntry.selectedIndex];
      if (item) activateMenuItem(item);
      return;
    }
    if (currentScreen === "travel-logs") {
      travelLogsRef.current?.handleCenterSelect();
      return;
    }
    togglePlayPause();
  }, [currentScreen, currentMenuItems, currentEntry.selectedIndex, activateMenuItem, togglePlayPause]);

  // Unified Konami handler for Click Wheel cardinal buttons & Center Select
  const handleMusicWheelCodeInput = useCallback(
    (input: CodeInput, fallbackAction: () => void) => {
      if (isHiddenMusicUnlocked || !MUSIC_CODE_SCREENS.has(currentScreen)) {
        fallbackAction();
        return;
      }

      const step = codeStepRef.current;

      // Step 0 -> 1 on MENU ("up"): delay back so double-tap enters code mode cleanly
      if (step === 0 && input === "up") {
        codeStepRef.current = 1;
        setCodeStep(1);
        scheduleCodeIdleReset();
        clearPendingMenuBack();
        pendingMenuBackTimerRef.current = window.setTimeout(() => {
          pendingMenuBackTimerRef.current = null;
          goBack();
        }, MENU_BACK_DELAY_MS);
        return;
      }

      // Step 1 -> 2 on second MENU ("up"): cancel pending back and lock into code entry
      if (step === 1 && input === "up") {
        clearPendingMenuBack();
        codeStepRef.current = 2;
        setCodeStep(2);
        scheduleCodeIdleReset();
        playWheelTick(tickCtxRef);
        return;
      }

      // Standard Konami prefix fallback if user taps extra "up" at step 2
      if (step === 2 && input === "up") {
        scheduleCodeIdleReset();
        playWheelTick(tickCtxRef);
        return;
      }

      // Active code progression (steps 2..8)
      if (step >= 2 && input === KONAMI_SEQUENCE[step]) {
        if (step === KONAMI_SEQUENCE.length - 1) {
          triggerHiddenMusicUnlock();
          return;
        }
        const next = step + 1;
        codeStepRef.current = next;
        setCodeStep(next);
        scheduleCodeIdleReset();
        playWheelTick(tickCtxRef);
        return;
      }

      // Wrong input cancels code progress and performs normal button action
      clearPendingMenuBack();
      resetCodeProgress();
      fallbackAction();
    },
    [
      isHiddenMusicUnlocked,
      currentScreen,
      scheduleCodeIdleReset,
      clearPendingMenuBack,
      goBack,
      triggerHiddenMusicUnlock,
      resetCodeProgress,
    ]
  );

  // Keyboard support (Arrow keys + Enter for Konami code + navigation)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        holdStartup ||
        isBooting ||
        welcomeStage === "showing" ||
        welcomeStage === "fading-out"
      ) {
        return;
      }
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (isGameScreen) {
        if (e.key === "Escape") {
          e.preventDefault();
          goBack();
          return;
        }
        const gameKeyMap: Record<string, IpodGameAction | undefined> = {
          ArrowUp: "up",
          w: "up",
          W: "up",
          ArrowDown: "down",
          s: "down",
          S: "down",
          ArrowLeft: "left",
          a: "left",
          A: "left",
          ArrowRight: "right",
          d: "right",
          D: "right",
          Enter: "select",
          " ": "select",
          p: "pause",
          P: "pause",
        };
        const gameAction = gameKeyMap[e.key];
        if (gameAction) {
          e.preventDefault();
          gameRef.current?.sendInput(gameAction);
        }
        return;
      }

      const keyMap: Record<string, CodeInput | undefined> = {
        ArrowUp: "up",
        ArrowDown: "down",
        ArrowLeft: "left",
        ArrowRight: "right",
        Enter: "enter",
      };
      const codeInput = keyMap[e.key];

      if (codeInput && !isHiddenMusicUnlocked && MUSIC_CODE_SCREENS.has(currentScreen)) {
        const step = codeStepRef.current;
        if (codeInput === KONAMI_SEQUENCE[step]) {
          e.preventDefault();
          clearPendingMenuBack();
          if (step === KONAMI_SEQUENCE.length - 1) {
            triggerHiddenMusicUnlock();
          } else {
            const next = step + 1;
            codeStepRef.current = next;
            setCodeStep(next);
            scheduleCodeIdleReset();
            playWheelTick(tickCtxRef);
          }
          return;
        }
        if (step === 2 && codeInput === "up") {
          e.preventDefault();
          scheduleCodeIdleReset();
          playWheelTick(tickCtxRef);
          return;
        }
        if (step > 0) {
          clearPendingMenuBack();
          resetCodeProgress();
        }
      }

      if (e.key === "ArrowDown") {
        e.preventDefault();
        moveSelection(1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        moveSelection(-1);
      } else if (e.key === "Enter" && MENU_SCREENS.has(currentScreen)) {
        e.preventDefault();
        handleDefaultCenterSelect();
      } else if (e.key === "Escape" || e.key === "Backspace") {
        if (navStack.length > 1) {
          e.preventDefault();
          goBack();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    holdStartup,
    isBooting,
    welcomeStage,
    isGameScreen,
    isHiddenMusicUnlocked,
    currentScreen,
    navStack.length,
    clearPendingMenuBack,
    triggerHiddenMusicUnlock,
    scheduleCodeIdleReset,
    resetCodeProgress,
    moveSelection,
    handleDefaultCenterSelect,
    goBack,
  ]);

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
    if (isGameScreen) return;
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

  const runWheelZoneButton = (codeInput: CodeInput, fallbackAction: () => void) => {
    if (isGameScreen) return;
    if (didScrubWheelRef.current) return;
    if (holdStartup || isBooting || welcomeStage === "showing" || welcomeStage === "fading-out") {
      return;
    }
    playRetroUiSound(COMPUTER_CLICK_SFX_SRC, 0.35);
    handleMusicWheelCodeInput(codeInput, fallbackAction);
  };

  const handleGameWheelPointerDown = (
    action: IpodGameAction,
    e: ReactPointerEvent<HTMLButtonElement>
  ) => {
    if (!isGameScreen) return;
    e.preventDefault();
    e.stopPropagation();
    if (holdStartup || isBooting || welcomeStage === "showing" || welcomeStage === "fading-out") {
      return;
    }
    playWheelTick(tickCtxRef);
    gameRef.current?.sendInput(action);
  };

  const selectedIdx = Math.min(
    Math.max(0, currentEntry.selectedIndex),
    Math.max(0, currentMenuItems.length - 1)
  );
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const remaining = Math.max(0, duration - currentTime);
  const isMenuScreen = MENU_SCREENS.has(currentScreen);
  const activeSocialPlatform: IpodSocialPlatform | null =
    currentScreen === "social-instagram"
      ? "instagram"
      : currentScreen === "social-linkedin"
      ? "linkedin"
      : currentScreen === "social-github"
      ? "github"
      : null;

  const renderCodeHint = () => (
    <div
      aria-hidden="true"
      className="select-none pointer-events-none flex items-center gap-[3px] text-[9px] tracking-[0.12em] leading-none font-mono"
    >
      {KONAMI_SYMBOLS.map((sym, idx) => {
        const isMatched = !isHiddenMusicUnlocked && idx < codeStep;
        return (
          <span
            key={idx}
            className={
              isHiddenMusicUnlocked
                ? "text-[#52525b]"
                : isMatched
                ? "text-[#18181b] font-bold"
                : "text-[#a1a1aa]"
            }
          >
            {sym}
          </span>
        );
      })}
    </div>
  );

  return (
    <div
      className="h-[100dvh] w-screen overflow-hidden bg-gradient-to-b from-[#141518] via-[#0c0d10] to-[#050608] flex items-center justify-center sm:p-4 select-none"
      style={{ fontFamily: IPOD_FONT_FAMILY }}
    >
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

      {/* 2000s Classic Black iPod Shell */}
      <div className="relative w-full h-full sm:max-w-[410px] sm:max-h-[820px] sm:rounded-[34px] bg-gradient-to-b from-[#2b2d33] via-[#17181c] to-[#0b0c0f] border border-white/15 shadow-[0_26px_64px_rgba(0,0,0,0.82),inset_0_1.5px_1px_rgba(255,255,255,0.28),inset_0_-4px_12px_rgba(0,0,0,0.7)] flex flex-col justify-between p-3.5 pt-4 pb-5 gap-3">
        {/* Subtle piano-black top sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 sm:rounded-t-[34px] bg-gradient-to-b from-white/[0.08] to-transparent"
        />

        {/* ================= TOP HALF: RECESSED BLACK BEZEL + WHITE/GREY LCD ================= */}
        <div className="relative z-10 flex-[1.42] min-h-0 rounded-[10px] bg-[#060709] p-1.5 border border-[#3f3f46]/80 shadow-[inset_0_2px_10px_rgba(0,0,0,0.95),0_1px_0_rgba(255,255,255,0.12)] flex flex-col">
          <div className="relative flex-1 min-h-0 rounded-[5px] bg-white overflow-hidden flex flex-col border border-black">
            {/* Classic White/Silver iPod Top Status Bar */}
            <header
              className="h-6 px-2 shrink-0 flex items-center justify-between gap-2 border-b border-[#b4b7be] text-[#18181b]"
              style={{
                background:
                  "linear-gradient(180deg, #fafafa 0%, #e5e7eb 48%, #d4d7dd 52%, #e9ebef 100%)",
              }}
            >
              <div className="flex items-center gap-1.5 min-w-[54px]">
                {navStack.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      playRetroUiSound(COMPUTER_CLICK_SFX_SRC, 0.35);
                      goBack();
                    }}
                    aria-label="Back to previous menu"
                    className="text-[10.5px] font-bold text-[#27272a] hover:text-black cursor-pointer pr-0.5 leading-none"
                  >
                    ‹ Back
                  </button>
                )}
                <span
                  className="text-[9.5px] text-[#3f3f46] font-bold leading-none"
                  aria-hidden="true"
                >
                  {isPlaying ? "▶" : "❚❚"}
                </span>
              </div>

              <span className="text-[11.5px] font-bold tracking-tight truncate text-center text-[#18181b]">
                {SCREEN_TITLES[currentScreen]}
              </span>

              <div className="flex items-center justify-end gap-1.5 min-w-[54px]">
                {clockLabel && (
                  <span className="text-[9.5px] font-semibold tabular-nums text-[#3f3f46]">
                    {clockLabel}
                  </span>
                )}
                <IpodBatteryIcon />
              </div>
            </header>

            {/* LCD Viewport */}
            <div className="relative flex-1 min-h-0 overflow-hidden bg-white">
              {isMenuScreen ? (
                <div className="flex flex-col h-full bg-white">
                  {currentScreen === "games" && (
                    <div className="shrink-0 px-3 py-1.5 border-b border-[#d4d4d8] bg-gradient-to-b from-[#f4f4f5] to-[#e4e4e7] text-center text-[10.5px] font-semibold text-[#52525b]">
                      More (non-vibecoded) games available on desktop!
                    </div>
                  )}
                  {currentScreen === "more-music" && (
                    <div className="shrink-0 px-3 py-1.5 border-b border-[#d4d4d8] bg-gradient-to-b from-[#f4f4f5] to-[#e4e4e7] text-center text-[10.5px] font-semibold text-[#52525b]">
                      Michael&apos;s Apple Music Playlists
                    </div>
                  )}
                  <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-[#ececef]">
                    {currentMenuItems.map((item, idx) => {
                      const isSelected = idx === selectedIdx;
                      const isPlayingThisTrack =
                        currentScreen === "music" &&
                        item.id === `track-${activeTrack.id}`;
                      const rowStyle = isSelected
                        ? {
                            background:
                              "linear-gradient(180deg, #52525b 0%, #3f3f46 49%, #27272a 51%, #3f3f46 100%)",
                          }
                        : undefined;
                      const rowClassName = `w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? "text-white"
                          : "text-[#18181b] hover:bg-[#f4f4f5]"
                      }`;
                      const rowContent = (
                        <>
                          <div className="flex items-center gap-2 min-w-0">
                            {item.badgeColor && (
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/25"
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
                                  isSelected ? "text-[#d4d4d8]" : "text-[#71717a]"
                                }`}
                              >
                                {item.subtitle}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {isPlayingThisTrack && (
                              <span className="text-[10px] font-bold">
                                {isPlaying ? "♪" : "❚❚"}
                              </span>
                            )}
                            <span
                              className={`text-sm font-bold leading-none ${
                                isSelected ? "text-white" : "text-[#a1a1aa]"
                              }`}
                              aria-hidden="true"
                            >
                              {item.action.type === "external" ? "↗" : "›"}
                            </span>
                          </div>
                        </>
                      );

                      if (item.action.type === "external") {
                        return (
                          <a
                            key={item.id}
                            ref={
                              isSelected
                                ? (el) => {
                                    activeMenuRowRef.current = el;
                                  }
                                : undefined
                            }
                            href={item.action.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => {
                              playRetroUiSound(COMPUTER_CLICK_SFX_SRC, 0.35);
                              setNavStack((prev) => {
                                const next = [...prev];
                                const top = next[next.length - 1];
                                if (top) {
                                  next[next.length - 1] = { ...top, selectedIndex: idx };
                                }
                                return next;
                              });
                            }}
                            style={rowStyle}
                            className={rowClassName}
                          >
                            {rowContent}
                          </a>
                        );
                      }

                      return (
                        <button
                          key={item.id}
                          ref={
                            isSelected
                              ? (el) => {
                                  activeMenuRowRef.current = el;
                                }
                              : undefined
                          }
                          type="button"
                          onClick={() => {
                            playRetroUiSound(COMPUTER_CLICK_SFX_SRC, 0.35);
                            setNavStack((prev) => {
                              const next = [...prev];
                              const top = next[next.length - 1];
                              if (top) {
                                next[next.length - 1] = { ...top, selectedIndex: idx };
                              }
                              return next;
                            });
                            activateMenuItem(item);
                          }}
                          style={rowStyle}
                          className={rowClassName}
                        >
                          {rowContent}
                        </button>
                      );
                    })}
                  </div>

                  {/* More music button + subtle bottom-left arrow code hint inside Music app */}
                  {currentScreen === "music" && (
                    <div className="shrink-0 border-t border-[#d4d4d8] bg-[#fafafa]">
                      <div className="px-2.5 pt-2 pb-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            playRetroUiSound(COMPUTER_CLICK_SFX_SRC, 0.35);
                            pushScreen("more-music");
                          }}
                          className={`${IPOD_BTN} w-full px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] font-semibold`}
                        >
                          <span className="truncate">♪ More music from Michael</span>
                          <span aria-hidden="true" className="text-[#71717a] font-bold">
                            ›
                          </span>
                        </button>
                      </div>
                      <div className="px-2.5 py-1 border-t border-[#e4e4e7] flex items-center justify-between gap-2">
                        {renderCodeHint()}
                        <span className="text-[9px] text-[#71717a] tabular-nums">
                          {visiblePlaylist.length} tracks
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Mini Now Playing Strip on Home when playing */}
                  {currentScreen === "home" && isPlaying && (
                    <button
                      type="button"
                      onClick={() => pushScreen("now-playing")}
                      className="shrink-0 w-full px-3 py-1.5 border-t border-[#d4d4d8] bg-gradient-to-b from-[#f4f4f5] to-[#e4e4e7] flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="text-[10.5px] font-semibold text-[#18181b] truncate">
                        ♪ {activeTrack.title} — {activeTrack.artist}
                      </span>
                      <span className="text-[11px] font-bold text-[#52525b]">›</span>
                    </button>
                  )}

                  {/* Splash text at bottom of mobile main menu */}
                  {currentScreen === "home" && (
                    <div className="shrink-0 px-3 py-1.5 border-t border-[#d4d4d8] bg-[#fafafa] text-center text-[10px] font-semibold text-[#52525b]">
                      Get the full Michael experience on desktop!
                    </div>
                  )}
                </div>
              ) : currentScreen === "now-playing" ? (
                <div className="h-full flex flex-col justify-between p-3 bg-gradient-to-b from-[#ffffff] via-[#f4f4f5] to-[#e4e4e7] text-[#18181b]">
                  <div className="flex items-center justify-between text-[10.5px] font-semibold text-[#52525b]">
                    <span className="tabular-nums">
                      {safeTrackIndex + 1} of {visiblePlaylist.length}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isShuffled && (
                        <span className="px-1.5 py-0.5 bg-white text-[#18181b] border border-[#a1a1aa] rounded text-[9.5px]">
                          Shuffle
                        </span>
                      )}
                      <span className="px-1.5 py-0.5 bg-white text-[#3f3f46] border border-[#d4d4d8] rounded text-[9.5px]">
                        {isLooping ? "Repeat 1" : "Repeat All"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 my-auto">
                    {/* Album Art Box */}
                    <div
                      className="w-24 h-24 shrink-0 rounded-[5px] border border-[#3f3f46] shadow-[0_6px_14px_rgba(0,0,0,0.28)] flex items-center justify-center relative overflow-hidden"
                      style={{
                        background: `linear-gradient(135deg, ${activeTrack.labelColor} 0%, #18181b 100%)`,
                      }}
                    >
                      <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent pointer-events-none" />
                      <AlbumVinylDisc
                        labelColor={activeTrack.labelColor}
                        isSpinning={isPlaying}
                      />
                    </div>

                    <div className="flex-1 min-w-0 space-y-1">
                      <h2 className="text-[14px] font-bold text-[#18181b] leading-tight line-clamp-2">
                        {activeTrack.title}
                      </h2>
                      <p className="text-[11.5px] font-medium text-[#52525b] truncate">
                        {activeTrack.artist}
                      </p>
                    </div>
                  </div>

                  {/* Monochrome Glossy Scrubber + Arrow Code Hint */}
                  <div className="space-y-2">
                    <div className="space-y-1">
                      <div
                        onClick={(e) => {
                          const audio = audioRef.current;
                          if (
                            !audio ||
                            !Number.isFinite(audio.duration) ||
                            audio.duration <= 0
                          ) {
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
                        className="relative h-2.5 w-full bg-[#d4d4d8] border border-[#a1a1aa] rounded-full overflow-hidden shadow-[inset_0_1px_2px_rgba(0,0,0,0.22)] cursor-pointer"
                      >
                        <div
                          className="h-full transition-[width] duration-150"
                          style={{
                            width: `${progressPct}%`,
                            background:
                              "linear-gradient(180deg, #71717a 0%, #3f3f46 48%, #18181b 52%, #52525b 100%)",
                          }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[10px] font-mono text-[#52525b] tabular-nums">
                        <span>{formatClockTime(currentTime)}</span>
                        <span className="font-sans text-[9.5px] text-[#71717a]">
                          {isPlaying ? "Playing" : "Paused"}
                        </span>
                        <span>-{formatClockTime(remaining)}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      {renderCodeHint()}
                      <button
                        type="button"
                        onClick={() => {
                          playRetroUiSound(COMPUTER_CLICK_SFX_SRC, 0.35);
                          pushScreen("more-music");
                        }}
                        className={`${IPOD_BTN} px-2 py-0.5 text-[9.5px] font-semibold shrink-0 flex items-center gap-1`}
                      >
                        <span>More music from Michael</span>
                        <span aria-hidden="true" className="text-[#71717a] font-bold">
                          ›
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : activeSocialPlatform ? (
                <div className="h-full overflow-hidden flex flex-col">
                  <IpodSocialsView platform={activeSocialPlatform} />
                </div>
              ) : currentScreen === "travel-logs" ? (
                <div className="h-full w-full overflow-hidden">
                  <IpodTravelLogsView ref={travelLogsRef} />
                </div>
              ) : currentScreen === "game-crossy" ? (
                <div className="h-full w-full overflow-hidden">
                  <IpodCrossyRoad ref={gameRef} />
                </div>
              ) : currentScreen === "game-catrunner" ? (
                <div className="h-full w-full overflow-hidden">
                  <IpodCatRunner ref={gameRef} />
                </div>
              ) : (
                <div
                  ref={contentScrollRef}
                  className="h-full overflow-y-auto overflow-x-hidden bg-[#f4f4f5]"
                >
                  {currentScreen === "about" && (
                    <IpodAboutView onOpenSocial={handleOpenSocial} />
                  )}
                  {currentScreen === "projects" && <IpodProjectsView />}
                  {currentScreen === "employment" && <IpodEmploymentView />}
                  {currentScreen === "education" && <IpodEducationView />}
                  {currentScreen === "share" && <IpodShareView />}
                </div>
              )}

              {/* Unlocked Hidden Music Toast */}
              {showUnlockToast && (
                <div
                  role="status"
                  className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-[9100] rounded-full bg-[#18181b]/95 text-white border border-white/25 px-3.5 py-1.5 text-[11px] font-semibold shadow-lg whitespace-nowrap"
                >
                  ♪ Hidden Music Unlocked!
                </div>
              )}

              {(welcomeStage === "showing" || welcomeStage === "fading-out") && (
                <IpodWelcomeSheet
                  isFadingOut={welcomeStage === "fading-out"}
                  onChooseMain={handleWelcomeMainSite}
                  onChooseProfessional={handleWelcomeProfessionalSite}
                />
              )}

              {!holdStartup && (
                <BootScreen
                  onBootActiveChange={setIsBooting}
                  hideGlobalCursor={false}
                />
              )}
            </div>
          </div>
        </div>

        {/* ================= BOTTOM HALF: CLASSIC BLACK CLICK WHEEL ================= */}
        <div className="relative z-10 shrink-0 flex flex-col items-center justify-center py-1">
          <div
            ref={wheelRef}
            onPointerDown={handleWheelPointerDown}
            onPointerMove={handleWheelPointerMove}
            onPointerUp={handleWheelPointerUp}
            onPointerCancel={handleWheelPointerUp}
            className="relative touch-none w-[min(212px,30dvh)] h-[min(212px,30dvh)] rounded-full bg-gradient-to-b from-[#34363c] via-[#26282d] to-[#1b1c20] border border-[#4a4d55]/75 shadow-[0_10px_24px_rgba(0,0,0,0.65),inset_0_1px_2px_rgba(255,255,255,0.16),inset_0_-2px_6px_rgba(0,0,0,0.5)] flex items-center justify-center"
          >
            {/* MENU / UP (Top) */}
            <button
              type="button"
              onPointerDown={(e) => handleGameWheelPointerDown("up", e)}
              onClick={() => runWheelZoneButton("up", goBack)}
              aria-label={isGameScreen ? "Up" : "Menu / Back"}
              className={`absolute top-2.5 left-1/2 -translate-x-1/2 px-3 py-1 font-bold text-[#e4e4e7] hover:text-white active:scale-95 cursor-pointer ${
                isGameScreen ? "text-[16px] leading-none" : "text-[10.5px] tracking-[0.14em]"
              }`}
            >
              {isGameScreen ? "▲" : "MENU"}
            </button>

            {/* NEXT / RIGHT (Right) */}
            <button
              type="button"
              onPointerDown={(e) => handleGameWheelPointerDown("right", e)}
              onClick={() => runWheelZoneButton("right", handleNextTrack)}
              aria-label={isGameScreen ? "Right" : "Next track"}
              className={`absolute right-2.5 top-1/2 -translate-y-1/2 p-2 font-bold text-[#e4e4e7] hover:text-white active:scale-95 cursor-pointer ${
                isGameScreen ? "text-[16px] leading-none" : "text-[11px]"
              }`}
            >
              {isGameScreen ? "▶" : "▶▶❚"}
            </button>

            {/* PREV / LEFT (Left) */}
            <button
              type="button"
              onPointerDown={(e) => handleGameWheelPointerDown("left", e)}
              onClick={() => runWheelZoneButton("left", handlePrevTrack)}
              aria-label={isGameScreen ? "Left" : "Previous track"}
              className={`absolute left-2.5 top-1/2 -translate-y-1/2 p-2 font-bold text-[#e4e4e7] hover:text-white active:scale-95 cursor-pointer ${
                isGameScreen ? "text-[16px] leading-none" : "text-[11px]"
              }`}
            >
              {isGameScreen ? "◀" : "❚◀◀"}
            </button>

            {/* PLAY/PAUSE / DOWN (Bottom) */}
            <button
              type="button"
              onPointerDown={(e) => handleGameWheelPointerDown("down", e)}
              onClick={() => runWheelZoneButton("down", togglePlayPause)}
              aria-label={isGameScreen ? "Down" : "Play or Pause"}
              className={`absolute bottom-2.5 left-1/2 -translate-x-1/2 px-3 py-1 font-bold text-[#e4e4e7] hover:text-white active:scale-95 cursor-pointer ${
                isGameScreen ? "text-[16px] leading-none" : "text-[10.5px]"
              }`}
            >
              {isGameScreen ? "▼" : "▶❚❚"}
            </button>

            {/* Concave Piano-Black Center Select Button */}
            <button
              type="button"
              data-wheel-center="true"
              onPointerDown={(e) => handleGameWheelPointerDown("select", e)}
              onClick={() => runWheelZoneButton("enter", handleDefaultCenterSelect)}
              aria-label="Select"
              className="w-[37%] h-[37%] rounded-full bg-gradient-to-b from-[#111215] via-[#1c1e22] to-[#2c2f36] border border-[#454850] shadow-[inset_0_2px_6px_rgba(0,0,0,0.65),0_1px_1px_rgba(255,255,255,0.12)] active:scale-95 transition-transform cursor-pointer flex items-center justify-center text-[#d4d4d8] text-[12px]"
            >
              {isGameScreen ? "●" : null}
            </button>
          </div>

          <span className="mt-1.5 text-[9.5px] font-medium tracking-[0.14em] text-[#71717a] uppercase">
            {isGameScreen
              ? "Game Mode • Tap wheel to play • ‹ Back to exit"
              : "MTOS mPod • Slide wheel to scroll"}
          </span>
        </div>
      </div>
    </div>
  );
}
