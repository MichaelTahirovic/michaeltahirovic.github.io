"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  attachAudioToRetroSpeaker,
  detachAudioFromRetroSpeaker,
  resumeRetroSpeakerContext,
  setRetroSpeakerState,
} from "@/app/_computerScreen/utils/retroSpeakerAudio";

const BOOT_AUDIO_SRC = "/soundEffects/47313572-startup-sound-variation-fast-315898.mp3";
const BOOT_AUDIO_VOLUME = 0.65;
const BOOT_FADE_OUT_MS = 1400;

type BootStage =
  | "init"
  | "logo-in"
  | "logo-shift"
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

/** Renders the CRT boot overlay: logo fades in centered, shifts up, tagline fades in, holds 1s, then fades out. */
export default function BootScreen({
  onBootActiveChange,
  hideGlobalCursor = true,
  isZoomedOut = false,
}: {
  onBootActiveChange?: (isBooting: boolean) => void;
  hideGlobalCursor?: boolean;
  isZoomedOut?: boolean;
}) {
  const [stage, setStage] = useState<BootStage>("init");
  const isBootActive = stage !== "fading-out" && stage !== "done";
  const audioRef = useRef<HTMLAudioElement>(null);
  const fadeRafRef = useRef<number>(0);
  const stageRef = useRef<BootStage>(stage);
  const isZoomedOutRef = useRef(isZoomedOut);
  const unlockCleanupRef = useRef<(() => void) | null>(null);

  stageRef.current = stage;
  isZoomedOutRef.current = isZoomedOut;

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
      if (stageRef.current === "fading-out" || stageRef.current === "done") return;

      if (isZoomedOutRef.current) {
        attachAudioToRetroSpeaker(audio);
        setRetroSpeakerState({ enabled: true, audioActive: true });
      }
      resumeRetroSpeakerContext();

      void audio.play().catch(() => {
        if (unlockCleanupRef.current) return;

        const onUserGesture = () => {
          removeUnlockListeners();
          if (stageRef.current !== "fading-out" && stageRef.current !== "done") {
            startBootAudio();
          }
        };

        window.addEventListener("pointerdown", onUserGesture, { capture: true, once: true });
        window.addEventListener("keydown", onUserGesture, { capture: true, once: true });

        unlockCleanupRef.current = () => {
          window.removeEventListener("pointerdown", onUserGesture, { capture: true });
          window.removeEventListener("keydown", onUserGesture, { capture: true });
        };
      });
    };

    try {
      audio.currentTime = 0;
    } catch {
      // Ignore if metadata is not yet loaded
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
    const fadeLogoInTimer = window.setTimeout(() => {
      setStage("logo-in");
    }, 500);

    // Logo gradient reveal runs 500ms -> 2000ms (1500ms).
    const shiftLogoTimer = window.setTimeout(() => {
      setStage("logo-shift");
    }, 1900);

    // Vertical logo translation runs 2000ms -> 2600ms (600ms).
    const fadeTextInTimer = window.setTimeout(() => {
      setStage("text-in");
    }, 1900);

    // Text fade-in runs 2600ms -> 3300ms (700ms), then holds for 1000ms -> 4300ms.
    const fadeOutScreenTimer = window.setTimeout(() => {
      setStage("fading-out");
    }, 3500);

    // Unmount after the 700ms screen fade-out completes (4300 + 700 = 5000ms).
    const unmountTimer = window.setTimeout(() => {
      setStage("done");
    }, 5000);

    return () => {
      window.clearTimeout(fadeLogoInTimer);
      window.clearTimeout(shiftLogoTimer);
      window.clearTimeout(fadeTextInTimer);
      window.clearTimeout(fadeOutScreenTimer);
      window.clearTimeout(unmountTimer);
    };
  }, []);

  if (stage === "done") {
    return null;
  }

  const isLogoVisible = stage !== "init";
  const isLogoShifted =
    stage === "logo-shift" || stage === "text-in" || stage === "fading-out";
  const isTextVisible = stage === "text-in" || stage === "fading-out";
  const isFadingOut = stage === "fading-out";

  return (
    <>
      <audio ref={audioRef} src={BOOT_AUDIO_SRC} preload="auto" />
      <div
        aria-hidden={isFadingOut}
        className={`absolute inset-0 z-[10000] flex items-center justify-center bg-[#050608] transition-opacity duration-700 ease-in-out ${
          isFadingOut ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
      >
        <div className="flex flex-col items-center justify-center px-6 text-center">
          <img
            src="/media/osScreen/mtosLogo.svg"
            alt="MTOS"
            draggable={false}
            style={getGradientMaskStyle(isLogoVisible)}
            className="w-48 sm:w-76 h-auto select-none"
          />
          <div
            className="grid"
            style={{
              gridTemplateRows: isLogoShifted ? "1fr" : "0fr",
              transition:
                "grid-template-rows 600ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <div className="overflow-hidden min-h-0">
              <p
                className={`os-font-eurostile pt-1 pb-1 text-sm sm:text-base md:text-lg tracking-[0.12em] leading-snug select-none bg-clip-text text-transparent transition-opacity duration-700 ease-out ${
                  isTextVisible ? "opacity-100" : "opacity-0"
                }`}
                style={{
                  backgroundImage:
                    "linear-gradient(90deg, #30C8FF 0%, #DE09FF 50%, #DDA900 100%)",
                }}
              >
                A Michael Tahirovic Operating System
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
