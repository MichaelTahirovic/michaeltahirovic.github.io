"use client";

import { useState, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { TransformWrapper, TransformComponent, useControls } from "react-zoom-pan-pinch";
import { triggerMichaelAiEvent } from "./_computerScreen/utils/michaelAiStore";
import OsScreen from "./_computerScreen/osScreen";
import IpodMobile from "./_mobileIpod/ipodMobile";
import ShareEnvelopeOverlay from "./_shareLink/shareEnvelopeOverlay";
import { parseShareEnvelopeFromSearch } from "./_shareLink/shareLink";
import CrtDamageOverlay from "./deskComponents/crtDamageOverlay";
import Desk, { type DeskHandle } from "./deskComponents/desk";
import DeskPanToggle from "./deskComponents/deskPanToggle";
import DeskShelf from "./deskComponents/deskShelf";
import {
  DestructionOverlay,
  DestructionProvider,
  useDestruction,
} from "./deskComponents/destructionMode";
import { Preview3DProvider } from "./deskComponents/preview3D";
import {
  RoomLightAtmosphere,
  RoomLightingProvider,
} from "./deskComponents/roomLighting";
import UnderDesk from "./deskComponents/underDesk";

type MonitorPowerState = "on" | "turning-off" | "off" | "turning-on";

const ROOM_AMBIENT_SRC = "/soundEffects/freesound_community-refrigerator-hum-58719.mp3";
const ROOM_AMBIENT_VOLUME = 0.10;
const TV_OFF_SFX_SRC = "/soundEffects/freesound_community-tv-off-39915.mp3";
const TV_OFF_SFX_VOLUME = 0.65;

// Set page to load with just os screen on desktop
function DefaultLoadPosition() {
  useEffect(() => {
    if (window.matchMedia("(max-width: 767px)").matches) return;
    // Scroll to os center on mount
    window.scrollTo({
      left: window.innerWidth * 0.5,
      top: window.innerHeight * 0.37,
      behavior: "instant",
    });
  }, []);
}

const MOBILE_MEDIA_QUERY = "(max-width: 767px)";

function subscribeMobileMedia(callback: () => void): () => void {
  const media = window.matchMedia(MOBILE_MEDIA_QUERY);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function getIsMobileSnapshot(): boolean {
  return window.matchMedia(MOBILE_MEDIA_QUERY).matches;
}

function getIsMobileServerSnapshot(): boolean | null {
  return null;
}

function subscribeUrlSearch(callback: () => void): () => void {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
}

function getUrlSearchSnapshot(): string {
  return window.location.search;
}

function getUrlSearchServerSnapshot(): string {
  return "";
}

function getCrtCurveScale(isZoomedOut: boolean): number {
  if (typeof window === "undefined") {
    return isZoomedOut ? 32 : 20;
  }
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (isZoomedOut) {
    const screenW = Math.min(vw * 1.2705, vh * 1.617) * 0.616;
    return Math.max(18, screenW * 0.036);
  }
  const screenW = vw * 0.99;
  return Math.max(12, Math.min(36, screenW * 0.014));
}

// Generates a radial barrel-distortion displacement map for the SVG CRT filter
function CrtSvgFilter({ isZoomedOut }: { isZoomedOut: boolean }) {
  const [mapUrl, setMapUrl] = useState<string>("");
  const displacementRef = useRef<SVGFEDisplacementMapElement>(null);
  const crtScaleRef = useRef(20);
  const didMountRef = useRef(false);
  const isZoomedOutRef = useRef(isZoomedOut);
  const isAnimatingRef = useRef(false);

  useEffect(() => {
    isZoomedOutRef.current = isZoomedOut;
  }, [isZoomedOut]);

  useEffect(() => {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const img = ctx.createImageData(size, size);
    const data = img.data;

    for (let y = 0; y < size; y++) {
      const ny = (y / (size - 1)) * 2 - 1; // -1 to 1
      for (let x = 0; x < size; x++) {
        const nx = (x / (size - 1)) * 2 - 1; // -1 to 1
        const r2 = nx * nx + ny * ny;

        // Barrel curve: pull corners inward, bulge center outward
        const dx = (nx * r2) / 2;
        const dy = (ny * r2) / 2;

        const idx = (y * size + x) * 4;
        data[idx] = Math.round(128 + 127 * dx);     // R -> X displacement
        data[idx + 1] = Math.round(128 + 127 * dy); // G -> Y displacement
        data[idx + 2] = 128;
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
    setMapUrl(canvas.toDataURL("image/png"));
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (isAnimatingRef.current) return;
      const next = getCrtCurveScale(isZoomedOutRef.current);
      crtScaleRef.current = next;
      displacementRef.current?.setAttribute("scale", next.toFixed(2));
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (!mapUrl) return;
    const target = getCrtCurveScale(isZoomedOut);
    if (!didMountRef.current) {
      didMountRef.current = true;
      crtScaleRef.current = target;
      displacementRef.current?.setAttribute("scale", target.toFixed(2));
      return;
    }

    const start = crtScaleRef.current;
    const delay = isZoomedOut ? 0 : 300;
    const duration = 1400;
    let rafId = 0;
    isAnimatingRef.current = true;

    const timeoutId = window.setTimeout(() => {
      const startTime = performance.now();
      const step = (now: number) => {
        const liveTarget = getCrtCurveScale(isZoomedOutRef.current);
        const t = Math.min(1, (now - startTime) / duration);
        const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        const next = start + (liveTarget - start) * eased;
        crtScaleRef.current = next;
        displacementRef.current?.setAttribute("scale", next.toFixed(2));
        if (t < 1) {
          rafId = window.requestAnimationFrame(step);
        } else {
          isAnimatingRef.current = false;
        }
      };
      rafId = window.requestAnimationFrame(step);
    }, delay);

    return () => {
      isAnimatingRef.current = false;
      window.clearTimeout(timeoutId);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isZoomedOut, mapUrl]);

  if (!mapUrl) return null;

  return (
    <svg className="pointer-events-none fixed h-0 w-0 overflow-hidden" aria-hidden="true">
      <defs>
        <filter
          id="crt-curve"
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={mapUrl}
            result="crtMap"
            preserveAspectRatio="none"
            x="0%"
            y="0%"
            width="100%"
            height="100%"
          />
          <feDisplacementMap
            ref={displacementRef}
            in="SourceGraphic"
            in2="crtMap"
            scale={20}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}

export default function Home() {
  DefaultLoadPosition();

  const isMobile = useSyncExternalStore(
    subscribeMobileMedia,
    getIsMobileSnapshot,
    getIsMobileServerSnapshot
  );
  const urlSearch = useSyncExternalStore(
    subscribeUrlSearch,
    getUrlSearchSnapshot,
    getUrlSearchServerSnapshot
  );
  const sharePayload = useMemo(
    () => parseShareEnvelopeFromSearch(urlSearch),
    [urlSearch]
  );
  const [envelopeDismissed, setEnvelopeDismissed] = useState(false);
  const [isZoomedOut, setIsZoomedOut] = useState(false);

  const activeSharePayload = !envelopeDismissed ? sharePayload : null;
  const isEnvelopeOpen = activeSharePayload !== null;

  if (isMobile === null) {
    return <div className="w-screen h-[100dvh] bg-[#050608]" />;
  }

  if (isMobile) {
    return (
      <>
        <IpodMobile holdStartup={isEnvelopeOpen} />
        {activeSharePayload && (
          <ShareEnvelopeOverlay
            payload={activeSharePayload}
            onClose={() => setEnvelopeDismissed(true)}
          />
        )}
      </>
    );
  }

  return (
    <DestructionProvider isZoomedOut={isZoomedOut}>
      <HomeContent
        isZoomedOut={isZoomedOut}
        setIsZoomedOut={setIsZoomedOut}
        holdStartup={isEnvelopeOpen}
      />
      <DestructionOverlay />
      {activeSharePayload && (
        <ShareEnvelopeOverlay
          payload={activeSharePayload}
          onClose={() => setEnvelopeDismissed(true)}
        />
      )}
    </DestructionProvider>
  );
}

function HomeContent({
  isZoomedOut,
  setIsZoomedOut,
  holdStartup = false,
}: {
  isZoomedOut: boolean;
  setIsZoomedOut: React.Dispatch<React.SetStateAction<boolean>>;
  holdStartup?: boolean;
}) {
  const {
    isActive: isDestructionActive,
    stages,
    hitCounts,
    hitObject,
  } = useDestruction();

  const [isLocked, setIsLocked] = useState(true);

  // Safely lock/unlock body scroll according to isLocked
  useEffect(() => {
    if (isLocked) {
      const original = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = original;
      };
    }
  }, [isLocked]);

  // Handler for escaping matrix
  const [isUnderDesk, setIsUnderDesk] = useState(false);
  const [isPowerBarOn, setIsPowerBarOn] = useState(true);
  const [isLampOn, setIsLampOn] = useState(true);
  const [zoomScale, setZoomScale] = useState(1);
  const [powerState, setPowerState] = useState<MonitorPowerState>("on");
  const [bootCycle, setBootCycle] = useState(0);
  const zoomScaleTimerRef = useRef<number | null>(null);
  const powerTimerRef = useRef<number | null>(null);
  const wasPcOnBeforePowerCutRef = useRef(true);
  const isZoomedOutRef = useRef(isZoomedOut);
  const deskRef = useRef<DeskHandle>(null);
  const crtMonitorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (hitCounts.crt <= 0 || !isDestructionActive) return;
    const el = crtMonitorRef.current;
    if (!el) return;
    el.classList.remove("destruction-buckle");
    void el.offsetWidth;
    el.classList.add("destruction-buckle");
  }, [hitCounts.crt, isDestructionActive]);
  const roomAmbientRef = useRef<{
    ctx: AudioContext;
    gain: GainNode;
    source: AudioBufferSourceNode | null;
    loading: boolean;
    tvOffBuffer: AudioBuffer | null;
  } | null>(null);
  const tvOffRawPromiseRef = useRef<Promise<ArrayBuffer | null> | null>(null);
  const unmountedRef = useRef(false);

  useEffect(() => {
    isZoomedOutRef.current = isZoomedOut;
  }, [isZoomedOut]);

  const fetchTvOffRaw = () => {
    if (!tvOffRawPromiseRef.current) {
      tvOffRawPromiseRef.current = fetch(TV_OFF_SFX_SRC)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .catch(() => null);
    }
    return tvOffRawPromiseRef.current;
  };

  const ensureRoomAudioState = () => {
    let state = roomAmbientRef.current;
    if (!state) {
      const win = window as typeof globalThis & {
        webkitAudioContext?: typeof AudioContext;
      };
      const AudioCtx = win.AudioContext ?? win.webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(ctx.destination);

      state = { ctx, gain, source: null, loading: false, tvOffBuffer: null };
      roomAmbientRef.current = state;
    }

    if (state.ctx.state === "suspended") {
      void state.ctx.resume().catch(() => {});
    }

    return state;
  };

  const stopRoomAmbient = () => {
    const ambient = roomAmbientRef.current;
    roomAmbientRef.current = null;
    if (ambient) {
      try {
        ambient.source?.stop();
      } catch {
        // Ignore if already stopped
      }
      void ambient.ctx.close().catch(() => {});
    }
  };

  useEffect(() => {
    unmountedRef.current = false;
    void fetchTvOffRaw();
    return () => {
      unmountedRef.current = true;
      if (zoomScaleTimerRef.current !== null) {
        window.clearTimeout(zoomScaleTimerRef.current);
      }
      if (powerTimerRef.current !== null) {
        window.clearTimeout(powerTimerRef.current);
      }
      stopRoomAmbient();
    };
  }, []);

  useEffect(() => {
    const rampAmbientGain = (
      ctx: AudioContext,
      gain: GainNode,
      target: number,
      durationSec: number
    ) => {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(target, now + durationSec);
    };

    if (!isZoomedOut) {
      const state = roomAmbientRef.current;
      if (state) {
        rampAmbientGain(state.ctx, state.gain, 0, 0.7);
      }
      return;
    }

    const state = ensureRoomAudioState();
    if (!state) return;

    if (state.source) {
      rampAmbientGain(state.ctx, state.gain, ROOM_AMBIENT_VOLUME, 0.8);
      return;
    }

    if (state.loading) return;

    state.loading = true;
    const activeState = state;

    void (async () => {
      try {
        const res = await fetch(ROOM_AMBIENT_SRC);
        const buf = await res.arrayBuffer();
        const decoded = await activeState.ctx.decodeAudioData(buf);
        if (unmountedRef.current || roomAmbientRef.current !== activeState) {
          return;
        }
        const source = activeState.ctx.createBufferSource();
        source.buffer = decoded;
        source.loop = true;
        source.connect(activeState.gain);
        source.start(0);
        activeState.source = source;
        activeState.loading = false;

        if (isZoomedOutRef.current) {
          rampAmbientGain(
            activeState.ctx,
            activeState.gain,
            ROOM_AMBIENT_VOLUME,
            0.8
          );
        }
      } catch {
        activeState.loading = false;
      }
    })();
  }, [isZoomedOut]);

  const playPowerButtonSfx = () => {
    const state = ensureRoomAudioState();
    if (!state) return;

    const trigger = (ctx: AudioContext, buffer: AudioBuffer) => {
      if (unmountedRef.current || roomAmbientRef.current !== state) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const gain = ctx.createGain();
      gain.gain.value = TV_OFF_SFX_VOLUME;

      source.connect(gain);
      gain.connect(ctx.destination);
      source.start(0);
    };

    if (state.tvOffBuffer) {
      trigger(state.ctx, state.tvOffBuffer);
      return;
    }

    void (async () => {
      try {
        const raw = await fetchTvOffRaw();
        if (!raw || unmountedRef.current || roomAmbientRef.current !== state) return;
        const decoded = await state.ctx.decodeAudioData(raw.slice(0));
        if (unmountedRef.current || roomAmbientRef.current !== state) return;
        state.tvOffBuffer = decoded;
        trigger(state.ctx, decoded);
      } catch {
        // Ignore decode/playback errors
      }
    })();
  };

  const handlePowerToggle = () => {
    if (!isPowerBarOn) return;
    if (powerState === "turning-off" || powerState === "turning-on") return;

    playPowerButtonSfx();

    if (powerTimerRef.current !== null) {
      window.clearTimeout(powerTimerRef.current);
    }

    if (powerState === "on") {
      setPowerState("turning-off");
      triggerMichaelAiEvent("monitor-power", { isOn: false });
      powerTimerRef.current = window.setTimeout(() => {
        setPowerState("off");
        powerTimerRef.current = null;
      }, 660);
    } else {
      setBootCycle((prev) => prev + 1);
      setPowerState("turning-on");
      triggerMichaelAiEvent("monitor-power", { isOn: true });
      powerTimerRef.current = window.setTimeout(() => {
        setPowerState("on");
        powerTimerRef.current = null;
      }, 560);
    }
  };

  const handlePowerBarToggle = () => {
    if (powerTimerRef.current !== null) {
      window.clearTimeout(powerTimerRef.current);
      powerTimerRef.current = null;
    }

    if (isPowerBarOn) {
      const pcWasOn = powerState === "on" || powerState === "turning-on";
      wasPcOnBeforePowerCutRef.current = pcWasOn;
      setIsPowerBarOn(false);

      if (pcWasOn) {
        playPowerButtonSfx();
        setPowerState("turning-off");
        powerTimerRef.current = window.setTimeout(() => {
          setPowerState("off");
          powerTimerRef.current = null;
        }, 660);
      } else {
        setPowerState("off");
      }
    } else {
      setIsPowerBarOn(true);

      if (wasPcOnBeforePowerCutRef.current) {
        playPowerButtonSfx();
        setBootCycle((prev) => prev + 1);
        setPowerState("turning-on");
        powerTimerRef.current = window.setTimeout(() => {
          setPowerState("on");
          powerTimerRef.current = null;
        }, 560);
      }
    }
  };

  const handleEscape = () => {
    console.log("Escaping matrix, zooming out.");
    setIsZoomedOut((prev) => {
      const next = !prev;
      triggerMichaelAiEvent(next ? "zoom-out" : "zoom-in");
      if (!next) {
        setIsUnderDesk(false);
      }
      return next;
    });
  };

  const effectivePowerBarOn = isPowerBarOn && stages.messycables < 2;
  const effectiveLampOn = effectivePowerBarOn && isLampOn && stages.desklamp < 2;
  const isMonitorOff =
    !effectivePowerBarOn ||
    stages.dimensionpc >= 2 ||
    stages.crt >= 2 ||
    powerState === "off" ||
    powerState === "turning-off";
  const isCrtLightOn =
    effectivePowerBarOn &&
    stages.dimensionpc < 2 &&
    stages.crt < 2 &&
    (powerState === "on" || powerState === "turning-on");
  const canSmashCrt = isDestructionActive && isZoomedOut && !isUnderDesk;
  const crtBezelLightingClass =
    !isZoomedOut || isCrtLightOn
      ? "brightness-100"
      : effectiveLampOn
      ? "brightness-[0.76]"
      : "brightness-[0.30] contrast-[1.05]";

  return (
    <>
      <CrtSvgFilter isZoomedOut={isZoomedOut} />
      <TransformWrapper
        initialScale={1}
        minScale={0.5}
        maxScale={1.5}
        wheel={{ disabled: true }}
        pinch={{ disabled: true }}
        panning={{ disabled: true }}
        doubleClick={{ disabled: true }}
        onTransform={(_ref, state) => {
          const nextScale = state.scale;
          if (zoomScaleTimerRef.current !== null) {
            window.clearTimeout(zoomScaleTimerRef.current);
          }
          zoomScaleTimerRef.current = window.setTimeout(() => {
            setZoomScale((prev) => (Math.abs(prev - nextScale) < 0.001 ? prev : nextScale));
            zoomScaleTimerRef.current = null;
          }, 120);
        }}
        >  
          {/* Viewport container for vertical desk/under-desk pan */}
          <RoomLightingProvider
            isLampOn={effectiveLampOn}
            isCrtOn={isCrtLightOn}
            isPowerBarOn={effectivePowerBarOn}
            isZoomedOut={isZoomedOut}
            onToggleLamp={() => {
              if (!effectivePowerBarOn || isDestructionActive) return;
              setIsLampOn((prev) => {
                triggerMichaelAiEvent("lamp-toggle", { isOn: !prev });
                return !prev;
              });
            }}
            onTogglePowerBar={handlePowerBarToggle}
            onTogglePcPower={handlePowerToggle}
          >
            <Preview3DProvider isEnabled={isZoomedOut}>
            <div
              className={`relative w-screen h-[200vh] transition-transform duration-[950ms] ease-[cubic-bezier(0.45,0,0.25,1)] will-change-transform ${
                isUnderDesk ? "-translate-y-[100vh]" : "translate-y-0"
              }`}
            >
              {/* page container (must have for zoom to work) */}
              <div className="relative flex flex-row justify-center w-screen h-screen bg-blue-900">
                <img
                  src="/media/desk/blueWall.png"
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  decoding="async"
                  className="absolute z-0 w-full h-[60vh] opacity-10"
                />
            <div>
              {/* Desk */}
              <Desk ref={deskRef} isZoomedOut={isZoomedOut} />
              <div className="pointer-events-none select-none absolute inset-x-0 top-0 z-[6] h-[60vh] overflow-hidden">
                <div className="relative w-[min(92vw,120vh)] h-full mx-auto">
                  <DeskShelf />
                </div>
              </div>
              <div
                className={`relative z-[170] ${
                  isZoomedOut ? "pointer-events-none" : ""
                }`}
              >
                <TransformComponent
                  wrapperClass={isZoomedOut ? "!pointer-events-none" : ""}
                  contentClass={isZoomedOut ? "!pointer-events-none" : ""}
                >
                <div className={`flex flex-col items-center justify-center h-screen w-screen z-100 transition-colors ease-[cubic-bezier(0.45,0,0.25,1)] ${isZoomedOut ? "delay-300 duration-400 bg-gray-700/0 pointer-events-none" : "delay-800 duration-300 bg-gray-700"}`}>
                  {/* Computer screen container */}
                  <div
                    ref={crtMonitorRef}
                    className={`relative transition-all duration-[1450ms] ease-[cubic-bezier(0.45,0,0.25,1)] will-change-transform ${isZoomedOut ? "delay-0 w-[min(127.05vw,161.7vh)] h-[min(101.06vw,127.05vh)] translate-y-[-8vh] z-2 pointer-events-none" : "delay-300 w-screen h-screen translate-y-0"}`}
                  >
                    {/* Dark CRT glass backing tucked behind bezel so no wall gaps show around corners */}
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute bg-[#050608] transition-all duration-[1450ms] ease-[cubic-bezier(0.45,0,0.25,1)] ${isZoomedOut ? "delay-0 w-[67.5%] h-[68%] top-[8%] left-[15.5%] rounded-0" : "delay-300 w-[99%] h-[99%] top-[0.5%] left-[0.5%] rounded-4xl"}`}
                    />
                    {/* OsScreen viewport constrained strictly inside the visible CRT cutout beneath crtMonitor.png */}
                    <div
                      style={{ filter: "url(#crt-curve)" }}
                      className={`absolute z-[1] bg-[#050608] overflow-hidden pointer-events-auto transition-all duration-[1450ms] ease-[cubic-bezier(0.45,0,0.25,1)] ${isZoomedOut ? "delay-0 w-[61.6%] h-[62.2%] top-[10.4%] left-[18.4%] rounded-0" : "delay-300 w-[99%] h-[99%] top-[0.5%] left-[0.5%] rounded-4xl"}`}
                    >
                      <div
                        className={`w-full h-full origin-center ${
                          powerState === "turning-off"
                            ? "crt-screen-power-off pointer-events-none"
                            : isMonitorOff
                            ? "opacity-0 invisible pointer-events-none"
                            : powerState === "turning-on"
                            ? "crt-screen-power-on"
                            : ""
                        }`}
                      >
                        <OsScreen
                          onMatrixEscape={handleEscape}
                          zoomScale={zoomScale}
                          isZoomedOut={isZoomedOut}
                          bootCycle={bootCycle}
                          isPoweredOff={isMonitorOff}
                          isInteractionDisabled={isDestructionActive}
                          holdStartup={holdStartup}
                          onBeforeNavigate={stopRoomAmbient}
                          onZoomedCursorMove={(offsetX, offsetY) =>
                            deskRef.current?.onZoomedCursorMove(offsetX, offsetY)
                          }
                        />
                      </div>

                      {(powerState === "turning-off" || powerState === "turning-on") && (
                        <div
                          aria-hidden="true"
                          className={`pointer-events-none absolute inset-0 z-[10001] origin-center bg-white shadow-[0_0_24px_8px_rgba(224,242,254,0.9)] ${
                            powerState === "turning-off"
                              ? "crt-flash-power-off"
                              : "crt-flash-power-on"
                          }`}
                        />
                      )}

                      {isMonitorOff && powerState !== "turning-off" && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.06)_0%,rgba(5,6,8,0.85)_55%,#020305_100%)]"
                        />
                      )}
                    </div>
                    {/* Damage, off-state dim, and destruction hit-target overlay over the CRT glass */}
                    <div
                      aria-hidden={!canSmashCrt}
                      className={`absolute z-[2] overflow-hidden pointer-events-none transition-all duration-[1450ms] ease-[cubic-bezier(0.45,0,0.25,1)] ${isZoomedOut ? "delay-0 w-[67.5%] h-[68%] top-[8%] left-[15.5%] rounded-0" : "delay-300 w-[99%] h-[99%] top-[0.5%] left-[0.5%] rounded-4xl"}`}
                    >
                      <CrtDamageOverlay stage={stages.crt} />

                      {isZoomedOut && !effectiveLampOn && !isCrtLightOn && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 z-[10002] bg-[#030610]/55"
                        />
                      )}

                      {canSmashCrt && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            hitObject("crt", e.clientX, e.clientY);
                          }}
                          aria-label="Smash CRT monitor"
                          className="absolute inset-0 z-[10003] bg-transparent border-0 p-0 pointer-events-auto cursor-pointer focus:outline-none"
                        />
                      )}
                    </div>
                    <div
                      style={{
                        transitionProperty: "transform, opacity, scale, top",
                        transitionDuration: "1450ms, 950ms, 1450ms, 1450ms",
                        transitionTimingFunction: "cubic-bezier(0.45, 0, 0.25, 1)",
                        transitionDelay: isZoomedOut ? "0ms, 150ms, 0ms, 0ms" : "400ms, 800ms, 300ms, 300ms",
                      }}
                      className={`pointer-events-none select-none will-change-transform relative z-[3] w-full h-full origin-[49%_42%] ${
                        isZoomedOut ? "scale-100 opacity-100 top-0" : "scale-[1.5] opacity-0 top-15"
                      }`}
                    >
                      <img
                        src="/media/desk/crtMonitor.png"
                        alt="CRT Monitor"
                        draggable={false}
                        decoding="async"
                        className={`w-full h-full pointer-events-none select-none transition-[filter] duration-300 ${crtBezelLightingClass}`}
                      />
                      <button
                        type="button"
                        onClick={handlePowerToggle}
                        disabled={!isZoomedOut || isDestructionActive}
                        aria-label={
                          isMonitorOff ? "Turn monitor on" : "Turn monitor off"
                        }
                        aria-pressed={isCrtLightOn}
                        className={`absolute left-[31.35%] top-[82.55%] -translate-x-1/2 -translate-y-1/2 w-[2.9%] aspect-square rounded-full flex items-center justify-center transition-all duration-150 ${
                          isZoomedOut && !isDestructionActive
                            ? "pointer-events-auto cursor-pointer active:scale-95"
                            : "pointer-events-none"
                        }`}
                      >
                      </button>
                    </div>
                  </div>
                </div>
              </TransformComponent>
              </div>
              <RoomLightAtmosphere />
            </div>
              </div>
              <UnderDesk isUnderDesk={isUnderDesk} />
            </div>
            {isZoomedOut && (
              <DeskPanToggle
                isUnderDesk={isUnderDesk}
                onToggle={() =>
                  setIsUnderDesk((prev) => {
                    return !prev;
                  })
                }
              />
            )}
            </Preview3DProvider>
          </RoomLightingProvider>
      </TransformWrapper>
    </>
  );
}
