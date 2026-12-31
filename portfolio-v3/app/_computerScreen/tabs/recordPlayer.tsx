"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { triggerMichaelAiEvent } from "@/app/_computerScreen/utils/michaelAiStore";
import {
  attachAudioToRetroSpeaker,
  detachAudioFromRetroSpeaker,
  resumeRetroSpeakerContext,
  setRetroSpeakerState,
  stopRetroSpeakerImmediately,
} from "@/app/_computerScreen/utils/retroSpeakerAudio";

export interface Track {
  id: string;
  title: string;
  artist: string;
  src: string;
  labelColor: string;
  isDefault?: boolean;
}

export interface ExternalPlaylist {
  id: string;
  title: string;
  href: string;
  accentColor: string;
  imageSrc: string;
}

export const APPLE_MUSIC_PLAYLISTS: readonly ExternalPlaylist[] = [
  {
    id: "my-epic-playlist",
    title: "My Epic Playlist",
    href: "https://music.apple.com/ca/playlist/my-epic-playlist/pl.u-leyl096uP7g9Gp0",
    accentColor: "#fa233b",
    imageSrc: "/media/recordPlayer/myepciplaylist.jpg",
  },
  {
    id: "family-friendly-bangers",
    title: "Family Friendly Bangers",
    href: "https://music.apple.com/ca/playlist/family-friendly-bangers/pl.u-AkAm89GflbWDeMV",
    accentColor: "#f59e0b",
    imageSrc: "/media/recordPlayer/familyfriendly.jpg",
  },
  {
    id: "funky-jazz",
    title: "Funky Jazz",
    href: "https://music.apple.com/ca/playlist/funky-jazz/pl.u-AkAm8EeClbWDeMV",
    accentColor: "#0284c7",
    imageSrc: "/media/recordPlayer/funkyjazz.jpg",
  },
  {
    id: "house-music",
    title: "House Music",
    href: "https://music.apple.com/ca/playlist/house-music/pl.u-leyl1pGCP7g9Gp0",
    accentColor: "#8b5cf6",
    imageSrc: "/media/recordPlayer/housemusic.jpg",
  },
  {
    id: "hard-techno-bunker",
    title: "Hard Techno Bunker",
    href: "https://music.apple.com/ca/playlist/hard-techno-bunker/pl.f3cd6c0a70de4f25a57c05deb6e4da1e",
    accentColor: "#e11d48",
    imageSrc: "/media/recordPlayer/hardtechno.jpg",
  },
  {
    id: "im-literally-iron-man",
    title: "I'm Literally Iron Man",
    href: "https://music.apple.com/ca/playlist/im-literally-iron-man/pl.u-RRbV087seJzZMjo",
    accentColor: "#dc2626",
    imageSrc: "/media/recordPlayer/literallyironman.jpg",
  },
  {
    id: "fallout-76-appalachia-radio",
    title: "Fallout 76 Appalachia Radio",
    href: "https://music.apple.com/ca/playlist/fallout-76-appalachia-radio/pl.u-EdAVv0WI5DMJDo",
    accentColor: "#16a34a",
    imageSrc: "/media/recordPlayer/appalachiaradio.jpg",
  },
];

/**
 * Tracks served from portfolio-v3/public/music/.
 * To add more songs to the Record Crate, drop an .mp3 into public/music/
 * and append a Track object here.
 */
export const PLAYLIST: readonly Track[] = [
  {
    id: "cocktail-jazz",
    title: "Cocktail Jazz",
    artist: "Alex Morgan",
    src: "/music/alex-morgan-cocktail-jazz-556233.mp3",
    labelColor: "#d97706",
    isDefault: true,
  },
  {
    id: "game-8-bit",
    title: "Game 8-Bit On",
    artist: "Moodmode",
    src: "/music/moodmode-game-8-bit-on-278083.mp3",
    labelColor: "#2563eb",
  },
  {
    id: "hampsterdance",
    title: "Whistle Stop (Hampster Dance)",
    artist: "Original",
    src: "/music/hampsterdance-song-whistle-stop-original.mp3",
    labelColor: "#e11d48",
  },
  {
    id: "omfg-hello",
    title: "Hello",
    artist: "OMFG",
    src: "/music/OMFG%20-%20Hello%20(Official%20Audio).mp3",
    labelColor: "#ec4899",
  },
];

export const DEFAULT_HIDDEN_TRACKS: readonly Track[] = [
  {
    id: "chicago",
    title: "Chicago",
    artist: "Michael Jackson",
    src: "/music/hiddenMusic/Chicago.mp3",
    labelColor: "#dc2626",
  },
  {
    id: "careless-whisper",
    title: "Careless Whisper",
    artist: "George Michael",
    src: "/music/hiddenMusic/George%20Michael%20-%20George%20Michael%20-%20Careless%20Whisper%20(Official%20Video).mp3",
    labelColor: "#9333ea",
  },
  {
    id: "virtual-insanity",
    title: "Virtual Insanity",
    artist: "Jamiroquai",
    src: "/music/hiddenMusic/Jamiroquai%20-%20Virtual%20Insanity%20(Official%20Video).mp3",
    labelColor: "#0284c7",
  },
  {
    id: "one-beer",
    title: "One Beer",
    artist: "MF DOOM",
    src: "/music/hiddenMusic/MF%20DOOM%20One%20Beer%20Official%20Video.mp3",
    labelColor: "#16a34a",
  },
  {
    id: "animals",
    title: "Animals",
    artist: "Maroon 5",
    src: "/music/hiddenMusic/Maroon%205%20-%20Animals%20(Lyric%20Video).mp3",
    labelColor: "#b91c1c",
  },
  {
    id: "dreamer",
    title: "Dreamer",
    artist: "Ozzy Osbourne",
    src: "/music/hiddenMusic/OZZY%20OSBOURNE%20-%20_Dreamer_%20(Official%20Video).mp3",
    labelColor: "#6d28d9",
  },
  {
    id: "she-bangs",
    title: "She Bangs",
    artist: "Ricky Martin",
    src: "/music/hiddenMusic/Ricky%20Martin%20-%20She%20Bangs%20(Official%20English%20Version).mp3",
    labelColor: "#ea580c",
  },
  {
    id: "somewhere-i-belong",
    title: "Somewhere I Belong",
    artist: "Linkin Park",
    src: "/music/hiddenMusic/Somewhere%20I%20Belong%20(Official%20Music%20Video)%20%5B4K%20UPGRADE%5D%20%E2%80%93%20Linkin%20Park.mp3",
    labelColor: "#0891b2",
  },
  {
    id: "black-hole-sun",
    title: "Black Hole Sun",
    artist: "Soundgarden",
    src: "/music/hiddenMusic/Soundgarden%20-%20Black%20Hole%20Sun.mp3",
    labelColor: "#ca8a04",
  },
  {
    id: "loser",
    title: "Loser",
    artist: "Tame Impala",
    src: "/music/hiddenMusic/Tame%20Impala%20-%20Loser%20(Official%20Video).mp3",
    labelColor: "#7c3aed",
  },
  {
    id: "cry-for-me",
    title: "Cry For Me",
    artist: "The Weeknd",
    src: "/music/hiddenMusic/The%20Weeknd%20Cry%20For%20Me%20Audio.mp3",
    labelColor: "#be123c",
  },
];

const SCRATCH_SFX_SRC = "/soundEffects/freesound_community-babyscratch-87371.mp3";
const SECONDS_PER_REVOLUTION = 8;
const SPIN_DEG_PER_SECOND = 150;

interface RecordPlayerProps {
  isOpen: boolean;
  isPoweredOff?: boolean;
  isBooting?: boolean;
  isZoomedOut?: boolean;
  isMaximized?: boolean;
  isHiddenMusicUnlocked?: boolean;
  hiddenTracks?: readonly Track[];
  onFocusWindow?: () => void;
  onControlsCollapsedChange?: (collapsed: boolean) => void;
}

type SwapPhase = "idle" | "out" | "in";
type ScratchDirection = "fwd" | "rew" | "hold" | null;

const formatTime = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

const pickRandomIndex = (excludeIndex: number, length: number): number => {
  if (length <= 1) return 0;
  const candidates: number[] = [];
  for (let i = 0; i < length; i++) {
    if (i !== excludeIndex) candidates.push(i);
  }
  return candidates[Math.floor(Math.random() * candidates.length)];
};

const RAISED_BTN =
  "border-2 border-t-white border-l-white border-r-[#808080] border-b-[#808080] bg-[#d4d0c8] text-[#1a1a1a] hover:bg-[#dedad2] active:border-t-[#808080] active:border-l-[#808080] active:border-r-white active:border-b-white cursor-pointer";

const PRESSED_BTN =
  "border-2 border-t-[#808080] border-l-[#808080] border-r-white border-b-white bg-[#c3bfb6] text-[#111827] cursor-pointer";

function VinylRecordSvg({
  labelColor,
  labelText = "MTOS",
  className = "w-full h-full",
}: {
  labelColor: string;
  labelText?: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 100 100" className={className}>
      <circle cx="50" cy="50" r="48" fill="#111317" stroke="#2d3138" strokeWidth="1.5" />
      <circle cx="50" cy="50" r="42" fill="none" stroke="#23272e" strokeWidth="1" />
      <circle cx="50" cy="50" r="35" fill="none" stroke="#2c313a" strokeWidth="1" />
      <circle cx="50" cy="50" r="28" fill="none" stroke="#20242b" strokeWidth="1" />
      {/* Groove sheen arcs so rotation and scratch motion read clearly */}
      <path
        d="M 50 7 A 43 43 0 0 1 82 22"
        fill="none"
        stroke="#6b7280"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.65"
      />
      <path
        d="M 18 78 A 43 43 0 0 1 50 93"
        fill="none"
        stroke="#4b5563"
        strokeWidth="1.75"
        strokeLinecap="round"
        opacity="0.5"
      />
      <circle cx="50" cy="50" r="18" fill={labelColor} />
      <circle cx="50" cy="50" r="15" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="1" />
      <text
        x="50"
        y="40"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="5.5"
        fontWeight="bold"
        fontFamily="monospace"
      >
        {labelText.slice(0, 6).toUpperCase()}
      </text>
      <circle cx="50" cy="50" r="3.6" fill="#e5e7eb" stroke="#111827" strokeWidth="1" />
    </svg>
  );
}

export default function RecordPlayerPage({
  isOpen,
  isPoweredOff = false,
  isBooting = false,
  isZoomedOut = false,
  isMaximized = false,
  isHiddenMusicUnlocked = false,
  hiddenTracks,
  onFocusWindow,
  onControlsCollapsedChange,
}: RecordPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const scratchAudioRef = useRef<HTMLAudioElement | null>(null);
  const platterRef = useRef<HTMLDivElement | null>(null);
  const vinylSpinWrapRef = useRef<HTMLDivElement | null>(null);

  const historyRef = useRef<number[]>([]);
  const shouldAutoPlayOnLoadRef = useRef(false);
  const wasOpenRef = useRef(false);
  const wasPlayingBeforeSuspendRef = useRef(false);
  const isPlayingRef = useRef(false);
  const autoplayBlockedRef = useRef(false);
  const isOpenRef = useRef(isOpen);
  const isPoweredOffRef = useRef(isPoweredOff);
  const isBootingRef = useRef(isBooting);
  const pausedByShredRef = useRef(false);

  const rotationDegRef = useRef(0);
  const swapTimersRef = useRef<number[]>([]);

  // Scratch interaction refs
  const isPointerDownRef = useRef(false);
  const didDragScratchRef = useRef(false);
  const isScratchingRef = useRef(false);
  const wasPlayingBeforeScratchRef = useRef(false);
  const lastAngleRadRef = useRef(0);
  const lastMoveTimeRef = useRef(0);
  const lastDirRef = useRef<-1 | 0 | 1>(0);
  const lastFlipSfxTimeRef = useRef(0);
  const scratchTimeRef = useRef(0);
  const scratchIdleTimerRef = useRef<number | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isShuffle, setIsShuffle] = useState(true);
  const [isLoopTrack, setIsLoopTrack] = useState(true);
  const [volume, setVolume] = useState(0.45);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isCrateOpen, setIsCrateOpen] = useState(false);
  const [crateView, setCrateView] = useState<"records" | "playlists">("records");
  const [isControlsCollapsed, setIsControlsCollapsed] = useState(true);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [swapPhase, setSwapPhase] = useState<SwapPhase>("idle");
  const [isScratching, setIsScratching] = useState(false);
  const [scratchDirection, setScratchDirection] = useState<ScratchDirection>(null);

  const volumeRef = useRef(volume);
  const isMutedRef = useRef(isMuted);
  const durationRef = useRef(duration);

  const activePlaylist = useMemo<readonly Track[]>(() => {
    if (!isHiddenMusicUnlocked) return PLAYLIST;
    const extras =
      hiddenTracks && hiddenTracks.length > 0
        ? hiddenTracks
        : DEFAULT_HIDDEN_TRACKS;
    const seenSrc = new Set(PLAYLIST.map((t) => t.src));
    const merged: Track[] = [...PLAYLIST];
    for (const track of extras) {
      if (!seenSrc.has(track.src)) {
        seenSrc.add(track.src);
        merged.push(track);
      }
    }
    return merged;
  }, [isHiddenMusicUnlocked, hiddenTracks]);

  const currentTrack = activePlaylist[currentIndex] ?? activePlaylist[0];
  const crateTracks = activePlaylist.map((track, index) => ({ track, index })).filter(
    ({ index }) => index !== currentIndex
  );

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    autoplayBlockedRef.current = autoplayBlocked;
  }, [autoplayBlocked]);

  useEffect(() => {
    isOpenRef.current = isOpen;
    isPoweredOffRef.current = isPoweredOff;
    isBootingRef.current = isBooting;
  }, [isOpen, isPoweredOff, isBooting]);

  useEffect(() => {
    volumeRef.current = volume;
    isMutedRef.current = isMuted;
  }, [volume, isMuted]);

  useEffect(() => {
    durationRef.current = duration;
  }, [duration]);

  const stopScratchAudio = useCallback(() => {
    if (scratchIdleTimerRef.current !== null) {
      window.clearTimeout(scratchIdleTimerRef.current);
      scratchIdleTimerRef.current = null;
    }
    const scratchAudio = scratchAudioRef.current;
    if (scratchAudio) {
      scratchAudio.pause();
      try {
        scratchAudio.currentTime = 0;
      } catch {
        // Ignore if metadata not yet loaded
      }
    }
  }, []);

  const clearSwapTimers = useCallback(() => {
    swapTimersRef.current.forEach((id) => window.clearTimeout(id));
    swapTimersRef.current = [];
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    const scratchAudio = scratchAudioRef.current;
    return () => {
      audio?.pause();
      scratchAudio?.pause();
      if (audio) detachAudioFromRetroSpeaker(audio);
      if (scratchAudio) detachAudioFromRetroSpeaker(scratchAudio);
      stopRetroSpeakerImmediately();
      clearSwapTimers();
      stopScratchAudio();
    };
  }, [clearSwapTimers, stopScratchAudio]);

  const attemptPlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;

    resumeRetroSpeakerContext();
    try {
      await audio.play();
      setIsPlaying(true);
      setAutoplayBlocked(false);
    } catch {
      setIsPlaying(false);
      setAutoplayBlocked(true);
    }
  }, []);

  const attemptPlayRef = useRef(attemptPlay);
  attemptPlayRef.current = attemptPlay;

  // Sync volume & mute state
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.volume = isMuted ? 0 : volume;
    }
    const scratchAudio = scratchAudioRef.current;
    if (scratchAudio) {
      scratchAudio.volume = isMuted ? 0 : Math.min(1, Math.max(0.28, volume * 1.15));
    }
  }, [volume, isMuted]);

  // Engage grainy early-2000s PC speaker filter whenever the monitor view is zoomed out
  useEffect(() => {
    const audioActive = isOpen && !isPoweredOff && !isBooting && (isPlaying || isScratching);

    if (isZoomedOut) {
      if (audioRef.current) attachAudioToRetroSpeaker(audioRef.current);
      if (scratchAudioRef.current) attachAudioToRetroSpeaker(scratchAudioRef.current);
    }

    setRetroSpeakerState({
      enabled: isZoomedOut,
      audioActive,
    });
  }, [isZoomedOut, isPlaying, isScratching, isOpen, isPoweredOff, isBooting]);

  // Pause desktop Record Player while Guitar Hero shred mode is active
  useEffect(() => {
    const handleShredMode = (event: Event) => {
      const detail = (event as CustomEvent<{ active?: boolean }>).detail;
      const active = Boolean(detail?.active);
      const audio = audioRef.current;

      if (active) {
        if (audio && !audio.paused) {
          pausedByShredRef.current = true;
          audio.pause();
          setIsPlaying(false);
        }
      } else if (pausedByShredRef.current) {
        pausedByShredRef.current = false;
        if (isOpenRef.current && !isPoweredOffRef.current && !isBootingRef.current) {
          void attemptPlayRef.current();
        }
      }
    };

    window.addEventListener("mtos:shred-mode", handleShredMode);
    return () => window.removeEventListener("mtos:shred-mode", handleShredMode);
  }, []);

  // Continuous JS-driven rotation so normal spin and manual scratching share the exact angle
  useEffect(() => {
    if (!isPlaying || isScratching || swapPhase !== "idle") return;

    let rafId = 0;
    let prevTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - prevTime) / 1000, 0.1);
      prevTime = now;
      rotationDegRef.current = (rotationDegRef.current + SPIN_DEG_PER_SECOND * dt) % 360;
      if (vinylSpinWrapRef.current) {
        vinylSpinWrapRef.current.style.transform = `rotate(${rotationDegRef.current}deg)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, isScratching, swapPhase]);

  // Manage open/close and CRT power/boot lifecycle
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!isOpen) {
      wasOpenRef.current = false;
      wasPlayingBeforeSuspendRef.current = false;
      shouldAutoPlayOnLoadRef.current = false;
      clearSwapTimers();
      stopScratchAudio();
      isPointerDownRef.current = false;
      isScratchingRef.current = false;
      setIsScratching(false);
      setScratchDirection(null);
      setSwapPhase("idle");
      setIsControlsCollapsed(true);
      setIsCrateOpen(false);
      setCrateView("records");
      audio.pause();
      audio.currentTime = 0;
      setIsPlaying(false);
      setAutoplayBlocked(false);
      setCurrentTime(0);
      return;
    }

    if (isPoweredOff || isBooting) {
      if (isPlayingRef.current || autoplayBlockedRef.current) {
        wasPlayingBeforeSuspendRef.current = true;
      }
      stopScratchAudio();
      isPointerDownRef.current = false;
      isScratchingRef.current = false;
      setIsScratching(false);
      setScratchDirection(null);
      audio.pause();
      setIsPlaying(false);
      return;
    }

    const openingFresh = !wasOpenRef.current;
    wasOpenRef.current = true;

    if (openingFresh || wasPlayingBeforeSuspendRef.current) {
      wasPlayingBeforeSuspendRef.current = false;
      void attemptPlay();
    }
  }, [isOpen, isPoweredOff, isBooting, attemptPlay, clearSwapTimers, stopScratchAudio]);

  // If browser blocked startup autoplay, resume automatically on first user gesture
  useEffect(() => {
    if (!autoplayBlocked || !isOpen || isPoweredOff || isBooting) return;

    const unlockAudio = () => {
      void attemptPlay();
    };

    window.addEventListener("pointerdown", unlockAudio, { capture: true, once: true });
    window.addEventListener("keydown", unlockAudio, { capture: true, once: true });

    return () => {
      window.removeEventListener("pointerdown", unlockAudio, { capture: true });
      window.removeEventListener("keydown", unlockAudio, { capture: true });
    };
  }, [autoplayBlocked, isOpen, isPoweredOff, isBooting, attemptPlay]);

  // Load and start playback whenever switching tracks intentionally
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (shouldAutoPlayOnLoadRef.current) {
      shouldAutoPlayOnLoadRef.current = false;
      audio.currentTime = 0;
      setCurrentTime(0);
      if (isOpen && !isPoweredOff && !isBooting) {
        void attemptPlay();
      }
    }
  }, [currentIndex, isOpen, isPoweredOff, isBooting, attemptPlay]);

  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || isPoweredOffRef.current || isBootingRef.current) return;

    if (isPlayingRef.current) {
      audio.pause();
      setIsPlaying(false);
      setAutoplayBlocked(false);
    } else {
      void attemptPlayRef.current();
    }
  }, []);

  const swapToRecord = useCallback(
    (index: number) => {
      if (index < 0 || index >= activePlaylist.length) return;
      const nextTrack = activePlaylist[index];

      if (index === currentIndex) {
        const audio = audioRef.current;
        if (audio) {
          audio.currentTime = 0;
          setCurrentTime(0);
          void attemptPlay();
        }
        return;
      }

      clearSwapTimers();
      stopScratchAudio();
      historyRef.current.push(currentIndex);
      setSwapPhase("out");
      triggerMichaelAiEvent("record-swap", { id: nextTrack?.id });

      const outTimer = window.setTimeout(() => {
        shouldAutoPlayOnLoadRef.current = true;
        rotationDegRef.current = 0;
        if (vinylSpinWrapRef.current) {
          vinylSpinWrapRef.current.style.transform = "rotate(0deg)";
        }
        setCurrentIndex(index);
        setSwapPhase("in");

        const inTimer = window.setTimeout(() => {
          setSwapPhase("idle");
        }, 180);
        swapTimersRef.current.push(inTimer);
      }, 140);

      swapTimersRef.current.push(outTimer);
    },
    [activePlaylist, currentIndex, attemptPlay, clearSwapTimers, stopScratchAudio]
  );

  const handleNext = useCallback(() => {
    const nextIdx = isShuffle
      ? pickRandomIndex(currentIndex, activePlaylist.length)
      : (currentIndex + 1) % activePlaylist.length;
    swapToRecord(nextIdx);
  }, [activePlaylist.length, currentIndex, isShuffle, swapToRecord]);

  const handlePrev = () => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }

    const prevIdx =
      historyRef.current.length > 0
        ? (historyRef.current.pop() as number)
        : (currentIndex - 1 + activePlaylist.length) % activePlaylist.length;
    swapToRecord(prevIdx);
  };

  const handleShuffleNow = () => {
    setIsShuffle(true);
    swapToRecord(pickRandomIndex(currentIndex, activePlaylist.length));
  };

  const handleEnded = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isLoopTrack) {
      audio.currentTime = 0;
      setCurrentTime(0);
      void attemptPlay();
      return;
    }

    handleNext();
  };

  const handleSeek = (nextTime: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = nextTime;
    scratchTimeRef.current = nextTime;
    setCurrentTime(nextTime);
  };

  // Click-and-drag vinyl scratching
  const handlePlatterPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || isPoweredOff || isBooting || swapPhase !== "idle") return;
    e.stopPropagation();
    e.preventDefault();
    onFocusWindow?.();

    const platterEl = platterRef.current;
    if (!platterEl) return;

    const rect = platterEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const startX = e.clientX;
    const startY = e.clientY;

    isPointerDownRef.current = true;
    didDragScratchRef.current = false;
    isScratchingRef.current = false;
    wasPlayingBeforeScratchRef.current = isPlayingRef.current;
    lastAngleRadRef.current = Math.atan2(e.clientY - cy, e.clientX - cx);
    lastMoveTimeRef.current = performance.now();
    lastDirRef.current = 0;
    scratchTimeRef.current = audioRef.current?.currentTime ?? currentTime;

    const onPointerMove = (moveEv: PointerEvent) => {
      if (!isPointerDownRef.current) return;
      const currentPlatter = platterRef.current;
      if (!currentPlatter) return;

      const curRect = currentPlatter.getBoundingClientRect();
      const centerX = curRect.left + curRect.width / 2;
      const centerY = curRect.top + curRect.height / 2;
      const dist = Math.hypot(moveEv.clientX - centerX, moveEv.clientY - centerY);
      const angleRad = Math.atan2(moveEv.clientY - centerY, moveEv.clientX - centerX);

      let deltaRad = angleRad - lastAngleRadRef.current;
      while (deltaRad > Math.PI) deltaRad -= Math.PI * 2;
      while (deltaRad < -Math.PI) deltaRad += Math.PI * 2;
      lastAngleRadRef.current = angleRad;

      const moveDist = Math.hypot(moveEv.clientX - startX, moveEv.clientY - startY);
      if (!didDragScratchRef.current) {
        if (moveDist <= 3 && Math.abs(deltaRad) <= 0.05) {
          return;
        }
        didDragScratchRef.current = true;
        isScratchingRef.current = true;
        setIsScratching(true);
        setScratchDirection("hold");
        triggerMichaelAiEvent("record-scratch");
        setAutoplayBlocked(false);
        audioRef.current?.pause();
      }

      const now = performance.now();
      if (dist < 8) {
        lastMoveTimeRef.current = now;
        return;
      }

      const deltaDeg = (deltaRad * 180) / Math.PI;
      rotationDegRef.current = (rotationDegRef.current + deltaDeg) % 360;
      if (vinylSpinWrapRef.current) {
        vinylSpinWrapRef.current.style.transform = `rotate(${rotationDegRef.current}deg)`;
      }

      const audio = audioRef.current;
      const trackDuration =
        audio && Number.isFinite(audio.duration) && audio.duration > 0
          ? audio.duration
          : durationRef.current;

      if (trackDuration > 0) {
        const scrubbedTime = Math.min(
          Math.max(0, scratchTimeRef.current + (deltaDeg / 360) * SECONDS_PER_REVOLUTION),
          trackDuration
        );
        scratchTimeRef.current = scrubbedTime;
        if (audio && Number.isFinite(scrubbedTime)) {
          audio.currentTime = scrubbedTime;
        }
        setCurrentTime(scrubbedTime);
      }

      if (deltaDeg > 0.2) {
        setScratchDirection("fwd");
      } else if (deltaDeg < -0.2) {
        setScratchDirection("rew");
      }

      const dir: -1 | 0 | 1 = deltaDeg > 0.35 ? 1 : deltaDeg < -0.35 ? -1 : 0;
      const scratchAudio = scratchAudioRef.current;
      if (dir !== 0 && scratchAudio) {
        const dtSec = Math.max((now - lastMoveTimeRef.current) / 1000, 0.008);
        const degPerSec = Math.abs(deltaDeg) / dtSec;
        scratchAudio.playbackRate = Math.min(1.85, Math.max(0.75, 0.8 + degPerSec / 450));
        scratchAudio.volume = isMutedRef.current
          ? 0
          : Math.min(1, Math.max(0.28, volumeRef.current * 1.15));

        if (
          lastDirRef.current !== 0 &&
          dir !== lastDirRef.current &&
          now - lastFlipSfxTimeRef.current > 160
        ) {
          try {
            scratchAudio.currentTime = 0;
          } catch {
            // Ignore seek failure before ready
          }
          lastFlipSfxTimeRef.current = now;
        }
        lastDirRef.current = dir;

        if (scratchAudio.paused) {
          resumeRetroSpeakerContext();
          void scratchAudio.play().catch(() => {});
        }

        if (scratchIdleTimerRef.current !== null) {
          window.clearTimeout(scratchIdleTimerRef.current);
        }
        scratchIdleTimerRef.current = window.setTimeout(() => {
          scratchAudio.pause();
          if (isScratchingRef.current) {
            setScratchDirection("hold");
          }
        }, 110);
      }

      lastMoveTimeRef.current = now;
    };

    const cleanup = () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };

    const onPointerUp = () => {
      cleanup();
      isPointerDownRef.current = false;
      stopScratchAudio();

      if (!didDragScratchRef.current) {
        togglePlayPause();
        return;
      }

      didDragScratchRef.current = false;
      isScratchingRef.current = false;
      setIsScratching(false);
      setScratchDirection(null);

      const audio = audioRef.current;
      if (audio && Number.isFinite(scratchTimeRef.current)) {
        audio.currentTime = scratchTimeRef.current;
      }

      if (
        wasPlayingBeforeScratchRef.current &&
        isOpenRef.current &&
        !isPoweredOffRef.current &&
        !isBootingRef.current
      ) {
        void attemptPlayRef.current();
      }
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
  };

  const toggleControlsCollapsed = () => {
    const next = !isControlsCollapsed;
    setIsControlsCollapsed(next);
    onControlsCollapsedChange?.(next);
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const tonearmOnRecord = (isPlaying || isScratching) && swapPhase === "idle";

  const statusText = isScratching
    ? scratchDirection === "rew"
      ? "◀◀ REW"
      : scratchDirection === "fwd"
      ? "▶▶ FWD"
      : "● HOLD"
    : autoplayBlocked
    ? "♪ CLICK ANYWHERE TO PLAY"
    : isPlaying
    ? "▶ PLAYING"
    : "❚❚ PAUSED";

  return (
    <div className="relative flex flex-col h-full w-full bg-[#d4d0c8] text-[#1a1a1a] select-none overflow-visible text-[12px]">
      <style>{`
        @keyframes rp-eq-pulse {
          0%, 100% { transform: scaleY(0.28); }
          50% { transform: scaleY(1); }
        }
        @keyframes rp-record-slide-in {
          0% {
            transform: translateX(-38px) scale(0.86);
            opacity: 0;
          }
          100% {
            transform: translateX(0) scale(1);
            opacity: 1;
          }
        }
        .rp-crate-scroll::-webkit-scrollbar {
          width: 6px;
        }
        .rp-crate-scroll::-webkit-scrollbar-track {
          background: #1a1410;
        }
        .rp-crate-scroll::-webkit-scrollbar-thumb {
          background: #5c493b;
          border-radius: 3px;
        }
      `}</style>

      <audio
        ref={audioRef}
        src={currentTrack.src}
        preload="metadata"
        onTimeUpdate={(e) => {
          if (!isScratchingRef.current) {
            setCurrentTime(e.currentTarget.currentTime);
          }
        }}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onDurationChange={(e) => setDuration(e.currentTarget.duration || 0)}
        onEnded={handleEnded}
        onPause={() => {
          if (!isScratchingRef.current) {
            setIsPlaying(false);
          }
        }}
        onPlay={() => {
          setIsPlaying(true);
          setAutoplayBlocked(false);
        }}
      />

      <audio ref={scratchAudioRef} src={SCRATCH_SFX_SRC} preload="auto" loop />

      {/* ================= LEFT-EXTENDING RECORD CRATE DRAWER ================= */}
      <aside
        aria-hidden={!isCrateOpen}
        onMouseDown={(e) => {
          e.stopPropagation();
          onFocusWindow?.();
        }}
        className={`flex flex-col bg-[#0054e3] p-[3px] pt-0 border border-[#003c74] transition-all duration-200 ease-out ${
          isMaximized
            ? "absolute top-0 left-[18px] h-full w-[224px] z-30 shadow-[4px_0_16px_rgba(0,0,0,0.45)]"
            : "absolute -top-12 right-[calc(100%+3px)] min-h-[250px] h-[calc(100%+2px)] w-[212px] z-20 rounded-l-[8px] shadow-[-4px_4px_14px_rgba(0,0,0,0.45)]"
        } ${
          isCrateOpen
            ? "opacity-100 translate-x-0 pointer-events-auto"
            : isMaximized
            ? "opacity-0 -translate-x-4 pointer-events-none"
            : "opacity-0 translate-x-4 pointer-events-none"
        }`}
      >
        {/* Slim XP-styled Crate Header */}
        <div
          className="flex items-center justify-between h-[26px] px-2 shrink-0 select-none gap-1"
          style={{
            background:
              "linear-gradient(180deg, #3c8cf8 0%, #0058ee 20%, #0046c7 85%, #0066ff 100%)",
          }}
        >
          <span className="text-[11px] font-bold text-white truncate [text-shadow:1px_1px_1px_#00246b]">
            {crateView === "playlists"
              ? "More Music"
              : `Record Crate (${crateTracks.length})`}
          </span>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => {
                setIsCrateOpen(false);
                setCrateView("records");
              }}
              aria-label="Close Record Crate"
              className="w-[17px] h-[17px] rounded-[2px] border border-white/85 flex items-center justify-center text-white text-[11px] font-bold leading-none hover:brightness-110 cursor-pointer"
              style={{
                background:
                  "linear-gradient(180deg, #f38b75 0%, #e14b2e 50%, #c73215 100%)",
              }}
            >
              ×
            </button>
          </div>
        </div>

        {/* Walnut Crate Interior */}
        <div className="flex-1 min-h-0 flex flex-col bg-[#241c17] border-t border-white/60 overflow-hidden">
          {crateView === "records" ? (
            <>
              <div className="rp-crate-scroll flex-1 min-h-0 overflow-y-auto p-2 flex flex-col gap-2.5">
                {crateTracks.map(({ track, index }) => (
                  <button
                    key={track.id}
                    type="button"
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      onFocusWindow?.();
                    }}
                    onClick={() => swapToRecord(index)}
                    className="group relative flex items-center pr-6 text-left cursor-pointer focus:outline-none"
                    title={`Load ${track.title} by ${track.artist} onto turntable`}
                  >
                    {/* Vinyl Disc Peeking Out Right */}
                    <div className="pointer-events-none absolute right-0.5 w-[56px] h-[56px] transition-transform duration-200 ease-out group-hover:translate-x-1 group-hover:rotate-12">
                      <VinylRecordSvg
                        labelColor={track.labelColor}
                        className="w-full h-full drop-shadow-[1px_2px_3px_rgba(0,0,0,0.75)]"
                      />
                    </div>

                    {/* Album Sleeve Front */}
                    <div className="relative z-10 w-full min-h-[54px] bg-[#f4efe4] text-[#1a1a1a] border-2 border-[#c7bca7] shadow-[2px_3px_6px_rgba(0,0,0,0.55)] overflow-hidden transition-transform duration-150 group-hover:-translate-x-0.5">
                      <div
                        className="h-[5px] w-full"
                        style={{ backgroundColor: track.labelColor }}
                      />
                      <div className="p-2 flex flex-col justify-center gap-0.5">
                        <div className="text-[11px] font-bold leading-tight truncate text-[#111827]">
                          {track.title}
                        </div>
                        <div className="text-[10px] leading-tight truncate text-[#4b5563]">
                          {track.artist}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              <div className="px-2 py-1.5 bg-[#1a1410] border-t border-[#3d3028] flex flex-col gap-1.5 shrink-0">
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    onFocusWindow?.();
                  }}
                  onClick={() => setCrateView("playlists")}
                  className={`${RAISED_BTN} w-full px-2 py-1 text-[10px] font-bold flex items-center justify-between gap-1`}
                >
                  <span className="truncate">♪ More music from Michael</span>
                  <span aria-hidden="true" className="shrink-0">›</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="px-2 py-1.5 bg-[#1a1410] border-b border-[#3d3028] flex items-center justify-between gap-1.5 shrink-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#f3e8d2] truncate">
                  Apple Music Playlists
                </span>
                <span className="text-[9px] text-[#c7bca7] shrink-0">
                  {APPLE_MUSIC_PLAYLISTS.length} lists
                </span>
              </div>

              <div className="rp-crate-scroll flex-1 min-h-0 overflow-y-auto p-2 flex flex-col gap-2">
                {APPLE_MUSIC_PLAYLISTS.map((playlist) => (
                  <a
                    key={playlist.id}
                    href={playlist.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      onFocusWindow?.();
                    }}
                    className="group shrink-0 flex items-stretch bg-[#f4efe4] hover:bg-white text-[#1a1a1a] border-2 border-[#c7bca7] shadow-[2px_3px_6px_rgba(0,0,0,0.55)] overflow-hidden transition-transform duration-150"
                    title={`Open ${playlist.title} on Apple Music`}
                  >
                    <div
                      className="w-[46px] h-[46px] shrink-0 border-r-2 border-[#c7bca7] bg-[#1a1410] overflow-hidden"
                    >
                      <img
                        src={playlist.imageSrc}
                        alt={playlist.title}
                        draggable={false}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0 px-2 py-1 flex items-center justify-between gap-1.5">
                      <span className="text-[11px] font-bold leading-snug line-clamp-2 text-[#111827]">
                        {playlist.title}
                      </span>
                      <span
                        aria-hidden="true"
                        className="text-[11px] font-bold text-[#6b7280] group-hover:text-[#111827] shrink-0"
                      >
                        ↗
                      </span>
                    </div>
                  </a>
                ))}
              </div>

              <div className="px-2 py-1.5 bg-[#1a1410] border-t border-[#3d3028] flex items-center justify-between shrink-0">
                <button
                  type="button"
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={() => setCrateView("records")}
                  className={`${RAISED_BTN} px-2.5 py-0.5 text-[10px] font-bold shrink-0`}
                >
                  ← Back to Records
                </button>
              </div>
            </>
          )}
        </div>
      </aside>

      {/* ================= MAIN TAB BODY & BOTTOM ARROW (CONTAINED WITHIN TAB BORDERS) ================= */}
      <div className="flex flex-col flex-1 min-h-0 w-full overflow-hidden">
      <div className="flex flex-row flex-1 min-h-0 w-full">
        {/* Left-Border Crate Expansion Arrow Strip */}
        <button
          type="button"
          onMouseDown={(e) => {
            e.stopPropagation();
            onFocusWindow?.();
          }}
          onClick={() => setIsCrateOpen((prev) => !prev)}
          aria-expanded={isCrateOpen}
          aria-label={isCrateOpen ? "Close Record Crate" : "Open Record Crate"}
          title={isCrateOpen ? "Close Record Crate" : "Open Record Crate"}
          className="w-[18px] shrink-0 bg-[#d4d0c8] hover:bg-[#e2dfd7] active:bg-[#c3bfb6] border-r border-[#808080] shadow-[inset_1px_0_0_#ffffff] flex items-center justify-center cursor-pointer"
        >
          <svg viewBox="0 0 10 14" className="w-[7px] h-[11px] pointer-events-none" aria-hidden="true">
            {isCrateOpen ? (
              <path d="M2 2L8 7L2 12Z" fill="#1f2937" />
            ) : (
              <path d="M8 2L2 7L8 12Z" fill="#1f2937" />
            )}
          </svg>
        </button>

        {/* Main Right Content Column */}
        <div className="flex-1 min-w-0 flex flex-col min-h-0">
          {/* ================= TURNTABLE DECK & LCD DISPLAY ================= */}
          <div
            className={`bg-[#231f1c] px-2 py-2 flex items-center gap-2 ${
              isControlsCollapsed ? "flex-1 min-h-0" : "border-b-2 border-[#808080] shrink-0"
            }`}
          >
            {/* Interactive Vinyl Platter & Tonearm */}
            <div
              ref={platterRef}
              role="slider"
              aria-label="Active vinyl record"
              aria-valuemin={0}
              aria-valuemax={Math.round(duration || 0)}
              aria-valuenow={Math.round(currentTime)}
              tabIndex={0}
              style={{ touchAction: "none" }}
              onMouseDown={(e) => {
                e.stopPropagation();
                onFocusWindow?.();
              }}
              onPointerDown={handlePlatterPointerDown}
              onKeyDown={(e) => {
                if (e.key === " " || e.key === "Enter") {
                  e.preventDefault();
                  togglePlayPause();
                }
              }}
              title="Click to Play/Pause • Drag to spin & scrub"
              className={`relative w-[104px] h-[104px] shrink-0 rounded-[5px] bg-[#171412] border-2 ${
                isScratching
                  ? "border-[#f59e0b]"
                  : "border-t-[#100e0c] border-l-[#100e0c] border-r-[#443c36] border-b-[#443c36]"
              } flex items-center justify-center cursor-pointer overflow-visible`}
            >
              {/* Metallic platter bed */}
              <div className="relative w-[90px] h-[90px] rounded-full bg-[#36322f] p-[4px] shadow-inner flex items-center justify-center overflow-visible">
                {/* Record swap transition wrapper */}
                <div
                  key={swapPhase === "in" ? `swap-${currentTrack.id}` : "steady"}
                  className={`w-full h-full transition-all duration-150 ${
                    swapPhase === "out"
                      ? "-translate-x-9 scale-90 opacity-0"
                      : "translate-x-0 scale-100 opacity-100"
                  }`}
                  style={
                    swapPhase === "in"
                      ? { animation: "rp-record-slide-in 180ms ease-out forwards" }
                      : undefined
                  }
                >
                  {/* Spinning vinyl disc */}
                  <div ref={vinylSpinWrapRef} className="w-full h-full will-change-transform">
                    <VinylRecordSvg
                      labelColor={currentTrack.labelColor}
                      className="w-full h-full"
                    />
                  </div>
                </div>
              </div>

              {/* Pivoting tonearm */}
              <div
                className="pointer-events-none absolute top-[4px] right-[4px] w-[15px] h-[64px] origin-[7.5px_7.5px] transition-transform duration-300 ease-out"
                style={{ transform: tonearmOnRecord ? "rotate(23deg)" : "rotate(0deg)" }}
              >
                <div className="w-[15px] h-[15px] rounded-full bg-[#9ca3af] border border-[#374151] flex items-center justify-center">
                  <div className="w-[6px] h-[6px] rounded-full bg-[#4b5563]" />
                </div>
                <div className="mx-auto w-[3px] h-[35px] bg-[#cbd5e1] border-x border-[#475569]" />
                <div className="mx-auto w-[7px] h-[10px] bg-[#334155] border border-[#94a3b8] rounded-[1px]" />
              </div>
            </div>

            {/* Retro LCD Screen */}
            <div className="flex-1 min-w-0 h-[104px] bg-[#0b1912] border-2 border-t-[#050b08] border-l-[#050b08] border-r-[#4c4640] border-b-[#4c4640] p-2 flex flex-col justify-between font-mono overflow-hidden">
              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <span
                  className={`text-[10px] font-bold tracking-wider truncate ${
                    isScratching
                      ? "text-[#fbbf24]"
                      : autoplayBlocked
                      ? "text-[#fbbf24] animate-pulse"
                      : isPlaying
                      ? "text-[#4ade80]"
                      : "text-[#86efac]/70"
                  }`}
                >
                  {statusText}
                </span>

                {/* Equalizer bars */}
                <div className="flex items-end gap-[2px] h-[10px] shrink-0" aria-hidden="true">
                  {[0, 0.18, 0.08, 0.28].map((delay, idx) => (
                    <span
                      key={idx}
                      className="w-[2.5px] h-full origin-bottom"
                      style={{
                        backgroundColor: isScratching ? "#fbbf24" : "#4ade80",
                        animation:
                          isPlaying || isScratching
                            ? `rp-eq-pulse 0.65s ease-in-out ${delay}s infinite`
                            : "none",
                        transform: isPlaying || isScratching ? undefined : "scaleY(0.22)",
                        opacity: isPlaying || isScratching ? 0.95 : 0.35,
                      }}
                    />
                  ))}
                </div>
              </div>

              <div className="min-w-0">
                <div className="text-[13px] font-bold text-[#a7f3d0] truncate leading-tight">
                  {currentTrack.title}
                </div>
                <div className="text-[11px] text-[#6ee7b7]/80 truncate leading-tight">
                  {currentTrack.artist}
                </div>
              </div>

              <div className="flex items-center justify-between text-[10px] text-[#4ade80]/90">
                <span>
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
                <div className="flex items-center gap-1.5">
                  <span className={isShuffle ? "text-[#fde047] font-bold" : "text-[#4ade80]/40"}>
                    SHUF
                  </span>
                  <span className={isLoopTrack ? "text-[#38bdf8] font-bold" : "text-[#4ade80]/40"}>
                    LOOP
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* ================= SCRUB BAR & TRANSPORT CONTROLS ================= */}
          {!isControlsCollapsed && (
            <div className="px-2.5 pt-2 pb-2 flex-1 min-h-0 flex flex-col justify-between gap-1.5 bg-[#d4d0c8]">
              {/* Progress / Seek Slider */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1 h-[14px] flex items-center">
                  <div className="w-full h-[6px] bg-[#808080] border border-t-[#404040] border-l-[#404040] border-r-white border-b-white overflow-hidden pointer-events-none">
                    <div className="h-full bg-[#0054e3]" style={{ width: `${progressPct}%` }} />
                  </div>
                  <input
                    type="range"
                    aria-label="Seek track position"
                    min={0}
                    max={duration > 0 ? duration : 1}
                    step={0.5}
                    value={Math.min(currentTime, duration > 0 ? duration : 1)}
                    onMouseDown={(e) => e.stopPropagation()}
                    onChange={(e) => handleSeek(Number(e.target.value))}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </div>
              </div>

              {/* Transport Buttons */}
              <div className="flex items-center justify-between gap-1 flex-wrap">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={handlePrev}
                    title="Previous track"
                    className={`${RAISED_BTN} px-2 py-1 text-[11px] font-bold`}
                  >
                    ⏮
                  </button>

                  <button
                    type="button"
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={togglePlayPause}
                    title={isPlaying ? "Pause" : "Play"}
                    className={`${
                      isPlaying ? PRESSED_BTN : RAISED_BTN
                    } px-2 py-1 text-[11px] font-bold min-w-[60px] flex items-center justify-center gap-1`}
                  >
                    <span>{isPlaying ? "❚❚" : "▶"}</span>
                    <span>{isPlaying ? "Pause" : "Play"}</span>
                  </button>

                  <button
                    type="button"
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={handleNext}
                    title={isShuffle ? "Next shuffled track" : "Next track"}
                    className={`${RAISED_BTN} px-2 py-1 text-[11px] font-bold`}
                  >
                    ⏭
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={() => setIsShuffle((prev) => !prev)}
                    title="Toggle shuffle playlist mode"
                    className={`${isShuffle ? PRESSED_BTN : RAISED_BTN} px-1.5 py-1 text-[10px] font-bold`}
                  >
                    {isShuffle ? "● Shuf" : "Shuf"}
                  </button>

                  <button
                    type="button"
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={handleShuffleNow}
                    title="Shuffle immediately to another song"
                    className={`${RAISED_BTN} px-1.5 py-1 text-[10px] font-bold`}
                  >
                    Spin
                  </button>

                  <button
                    type="button"
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={() => setIsLoopTrack((prev) => !prev)}
                    title="Loop current song"
                    className={`${isLoopTrack ? PRESSED_BTN : RAISED_BTN} px-1.5 py-1 text-[10px] font-bold`}
                  >
                    {isLoopTrack ? "● Loop" : "Loop"}
                  </button>
                </div>
              </div>

              {/* Volume Bar */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={() => setIsMuted((prev) => !prev)}
                  title={isMuted ? "Unmute" : "Mute"}
                  className={`${
                    isMuted ? PRESSED_BTN : RAISED_BTN
                  } px-1.5 py-0.5 text-[10px] font-bold shrink-0`}
                >
                  {isMuted || volume === 0 ? "Mute" : "Vol"}
                </button>

                <input
                  type="range"
                  aria-label="Volume"
                  min={0}
                  max={1}
                  step={0.02}
                  value={isMuted ? 0 : volume}
                  onMouseDown={(e) => e.stopPropagation()}
                  onChange={(e) => {
                    const nextVol = Number(e.target.value);
                    setVolume(nextVol);
                    if (nextVol > 0 && isMuted) setIsMuted(false);
                  }}
                  className="flex-1 h-2 accent-[#0054e3] cursor-pointer"
                />

                <span className="w-[34px] text-right font-mono text-[10px] text-[#333333] shrink-0">
                  {Math.round((isMuted ? 0 : volume) * 100)}%
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom-Border Controls Expansion Arrow Strip (within tab border) */}
      <button
        type="button"
        onMouseDown={(e) => {
          e.stopPropagation();
          onFocusWindow?.();
        }}
        onClick={toggleControlsCollapsed}
        aria-expanded={!isControlsCollapsed}
        aria-label={isControlsCollapsed ? "Show player controls" : "Hide player controls"}
        title={isControlsCollapsed ? "Show player controls" : "Hide player controls"}
        className="h-[16px] w-full shrink-0 bg-[#d4d0c8] hover:bg-[#e2dfd7] active:bg-[#c3bfb6] border-t border-[#808080] shadow-[inset_0_1px_0_#ffffff] flex items-center justify-center cursor-pointer"
      >
        <svg viewBox="0 0 14 10" className="w-[11px] h-[7px] pointer-events-none" aria-hidden="true">
          {isControlsCollapsed ? (
            <path d="M2 2L7 8L12 2Z" fill="#1f2937" />
          ) : (
            <path d="M2 8L7 2L12 8Z" fill="#1f2937" />
          )}
        </svg>
      </button>
      </div>
    </div>
  );
}
