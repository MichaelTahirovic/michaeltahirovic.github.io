"use client";

import { useState, useEffect, useRef } from "react";
import { TransformWrapper, TransformComponent, useControls } from "react-zoom-pan-pinch";
import OsScreen from "./_computerScreen/osScreen";

type MonitorPowerState = "on" | "turning-off" | "off" | "turning-on";

const ROOM_AMBIENT_SRC = "/soundEffects/freesound_community-refrigerator-hum-58719.mp3";
const ROOM_AMBIENT_VOLUME = 0.10;
const TV_OFF_SFX_SRC = "/soundEffects/freesound_community-tv-off-39915.mp3";
const TV_OFF_SFX_VOLUME = 0.65;
const DEFAULT_MOUSE_CABLE_D = "M 92 40.3 C -65 25, -140 -255, -560 -355";

// Set page to load with just os screen
function DefaultLoadPosition() {
  useEffect(() => {
    // Scroll to os center on mount
    window.scrollTo({
      left: window.innerWidth * 0.5,
      top: window.innerHeight * 0.37,
      behavior: "instant",
    });
  }, []);
}

// Generates a radial barrel-distortion displacement map for the SVG CRT filter
function CrtSvgFilter({ isZoomedOut }: { isZoomedOut: boolean }) {
  const [mapUrl, setMapUrl] = useState<string>("");
  const displacementRef = useRef<SVGFEDisplacementMapElement>(null);
  const crtScaleRef = useRef(20);
  const didMountRef = useRef(false);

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
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }

    const target = isZoomedOut ? 60 : 20;
    const start = crtScaleRef.current;
    const delay = isZoomedOut ? 0 : 300;
    const duration = 1400;
    let rafId = 0;

    const timeoutId = window.setTimeout(() => {
      const startTime = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / duration);
        const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        const next = start + (target - start) * eased;
        crtScaleRef.current = next;
        displacementRef.current?.setAttribute("scale", next.toFixed(2));
        if (t < 1) {
          rafId = window.requestAnimationFrame(step);
        }
      };
      rafId = window.requestAnimationFrame(step);
    }, delay);

    return () => {
      window.clearTimeout(timeoutId);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isZoomedOut]);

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
  const [isZoomedOut, setIsZoomedOut] = useState(false);
  const [zoomScale, setZoomScale] = useState(1);
  const [powerState, setPowerState] = useState<MonitorPowerState>("on");
  const [bootCycle, setBootCycle] = useState(0);
  const zoomScaleTimerRef = useRef<number | null>(null);
  const powerTimerRef = useRef<number | null>(null);
  const isZoomedOutRef = useRef(isZoomedOut);
  const mouseAnchorRef = useRef<HTMLDivElement>(null);
  const mouseImgRef = useRef<HTMLImageElement>(null);
  const rightHandRef = useRef<HTMLImageElement>(null);
  const cableBorderPathRef = useRef<SVGPathElement>(null);
  const cableOuterPathRef = useRef<SVGPathElement>(null);
  const cableInnerPathRef = useRef<SVGPathElement>(null);
  const deskMouseCurrentRef = useRef({ x: 0, y: 0 });
  const deskMouseTargetRef = useRef({ x: 0, y: 0 });
  const deskMouseRafRef = useRef<number | null>(null);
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
      if (deskMouseRafRef.current !== null) {
        window.cancelAnimationFrame(deskMouseRafRef.current);
        deskMouseRafRef.current = null;
      }
      stopRoomAmbient();
    };
  }, []);

  const applyDeskMouseOffset = (tx: number, ty: number) => {
    const rad = Math.PI / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const localTx = tx * cos - ty * sin;
    const localTy = tx * sin + ty * cos;

    if (mouseImgRef.current) {
      mouseImgRef.current.style.transform = `translate3d(${localTx.toFixed(2)}px, ${localTy.toFixed(2)}px, 0)`;
    }
    if (rightHandRef.current) {
      rightHandRef.current.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
    }

    const anchorWidth = mouseAnchorRef.current?.offsetWidth ?? 0;
    const unitsPerPx = anchorWidth > 0 ? 572 / anchorWidth : 0;
    const dxSvg = localTx * unitsPerPx;
    const dySvg = localTy * unitsPerPx;
    const d = `M ${(92 + dxSvg).toFixed(1)} ${(40.3 + dySvg).toFixed(1)} C ${(-65 + dxSvg).toFixed(1)} ${(25 + dySvg).toFixed(1)}, ${(-140 + dxSvg * 0.25).toFixed(1)} ${(-255 + dySvg * 0.25).toFixed(1)}, -560 -355`;

    cableBorderPathRef.current?.setAttribute("d", d);
    cableOuterPathRef.current?.setAttribute("d", d);
    cableInnerPathRef.current?.setAttribute("d", d);
  };

  const handleZoomedCursorMove = (offsetX: number, offsetY: number) => {
    if (!isZoomedOutRef.current) return;
    deskMouseTargetRef.current = { x: offsetX, y: offsetY };

    if (deskMouseRafRef.current !== null) return;

    const step = () => {
      const cur = deskMouseCurrentRef.current;
      const target = deskMouseTargetRef.current;
      const dx = target.x - cur.x;
      const dy = target.y - cur.y;

      if (Math.hypot(dx, dy) < 0.1) {
        cur.x = target.x;
        cur.y = target.y;
        applyDeskMouseOffset(cur.x, cur.y);
        deskMouseRafRef.current = null;
        return;
      }

      cur.x += dx * 0.30;
      cur.y += dy * 0.30;
      applyDeskMouseOffset(cur.x, cur.y);
      deskMouseRafRef.current = window.requestAnimationFrame(step);
    };

    deskMouseRafRef.current = window.requestAnimationFrame(step);
  };

  useEffect(() => {
    if (!isZoomedOut) {
      if (deskMouseRafRef.current !== null) {
        window.cancelAnimationFrame(deskMouseRafRef.current);
        deskMouseRafRef.current = null;
      }
      deskMouseCurrentRef.current = { x: 0, y: 0 };
      deskMouseTargetRef.current = { x: 0, y: 0 };
      applyDeskMouseOffset(0, 0);
    }
  }, [isZoomedOut]);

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
    if (powerState === "turning-off" || powerState === "turning-on") return;

    playPowerButtonSfx();

    if (powerTimerRef.current !== null) {
      window.clearTimeout(powerTimerRef.current);
    }

    if (powerState === "on") {
      setPowerState("turning-off");
      powerTimerRef.current = window.setTimeout(() => {
        setPowerState("off");
        powerTimerRef.current = null;
      }, 660);
    } else {
      setBootCycle((prev) => prev + 1);
      setPowerState("turning-on");
      powerTimerRef.current = window.setTimeout(() => {
        setPowerState("on");
        powerTimerRef.current = null;
      }, 560);
    }
  };

  const handleEscape = () => {
    console.log("Escaping matrix, zooming out.");
    setIsZoomedOut((prev) => !prev);
  };

  const isMonitorOff = powerState === "off" || powerState === "turning-off";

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
          {/* page container (must have for zoom to work) */}
          <div className="absolute flex flex-row justify-center w-screen h-screen bg-blue-900">
            <img src="/media/desk/blueWall.png" className="absolute z-0 w-full h-[60vh] opacity-5"/>
            <div>
              {/* Desk */}
              <div className="absolute bottom-0 w-full h-[40vh]">
                <img src="/media/desk/highResWood.png" className="w-full h-full"/>
              </div>
              <div
                className={`pointer-events-none select-none absolute inset-0 overflow-hidden transition-opacity duration-300 ease-in-out`}
              >
                <div className="relative w-[min(92vw,120vh)] h-full mx-auto">
                  <img
                    src="/media/desk/keyboard.png"
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    className="absolute top-[calc(50%+min(18vw,23.5vh))] left-[42%] -translate-x-1/2 rotate-1 w-[70%] h-auto object-contain drop-shadow-[0_10px_10px_rgba(0,0,0,0.45)]"
                  />
                  <div
                    ref={mouseAnchorRef}
                    className="absolute top-[calc(50%+min(18.5vw,24vh))] left-[80%] -rotate-1 w-[13.75%] aspect-[572/786]"
                  >
                    <svg
                      viewBox="0 0 572 786"
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
                    >
                      <defs>
                        <filter
                          id="mouse-cable-shadow"
                          filterUnits="userSpaceOnUse"
                          x="-900"
                          y="-700"
                          width="1900"
                          height="1400"
                        >
                          <feDropShadow
                            dx="0"
                            dy="24"
                            stdDeviation="12"
                            floodColor="rgba(0,0,0,0.45)"
                          />
                        </filter>
                      </defs>
                      <g filter="url(#mouse-cable-shadow)">
                        <path
                          ref={cableBorderPathRef}
                          d={DEFAULT_MOUSE_CABLE_D}
                          fill="none"
                          stroke="#d6d6d693"
                          strokeWidth={13.5}
                          strokeLinecap="butt"
                        />
                        <path
                          ref={cableOuterPathRef}
                          d={DEFAULT_MOUSE_CABLE_D}
                          fill="none"
                          stroke="#1e1e21"
                          strokeWidth={8.5}
                          strokeLinecap="round"
                        />
                        <path
                          ref={cableInnerPathRef}
                          d={DEFAULT_MOUSE_CABLE_D}
                          fill="none"
                          stroke="#08080a"
                          strokeWidth={4.8}
                          strokeLinecap="round"
                        />
                      </g>
                    </svg>
                    <img
                      ref={mouseImgRef}
                      src="/media/desk/mouse.png"
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      className="relative block w-full h-full object-contain will-change-transform drop-shadow-[0_8px_8px_rgba(0,0,0,0.45)]"
                    />
                  </div>
                  <img
                    src="/media/desk/lefthand.png"
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    className="absolute top-[calc(53%+min(22vw,28.5vh))] left-[4%] w-[25%] h-auto object-contain drop-shadow-[0_12px_12px_rgba(0,0,0,0.45)]"
                  />
                  <img
                    ref={rightHandRef}
                    src="/media/desk/righthand.png"
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    className="absolute top-[calc(50%+min(23vw,30vh))] left-[78%] w-[25%] h-auto object-contain will-change-transform drop-shadow-[0_12px_12px_rgba(0,0,0,0.45)]"
                  />
                </div>
              </div>
              <TransformComponent>
                <div className={`flex flex-col items-center justify-center h-screen w-screen z-100 transition-colors duration-400 ease-[cubic-bezier(0.45,0,0.25,1)] ${isZoomedOut ? "delay-300 bg-gray-700/0" : "delay-900 bg-gray-700"}`}>
                  {/* Computer screen container */}
                  <div className={`relative transition-all duration-[1450ms] ease-[cubic-bezier(0.45,0,0.25,1)] will-change-transform ${isZoomedOut ? "delay-0 w-[min(127.05vw,161.7vh)] h-[min(101.06vw,127.05vh)] translate-y-[-8vh] z-2" : "delay-300 w-screen h-screen translate-y-0"}`}>
                    <div
                      style={{ filter: "url(#crt-curve)" }}
                      className={`absolute bg-[#050608] overflow-hidden transition-all duration-[1450ms] ease-[cubic-bezier(0.45,0,0.25,1)] ${isZoomedOut ? "delay-0 w-[67.5%] h-[68%] top-[8%] left-[15.5%] rounded-0" : "delay-300 w-[99%] h-[99%] top-[0.5%] left-[0.5%] rounded-4xl"}`}
                    >
                      <div
                        className={`w-full h-full origin-center ${
                          powerState === "turning-off"
                            ? "crt-screen-power-off pointer-events-none"
                            : powerState === "off"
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
                          onBeforeNavigate={stopRoomAmbient}
                          onZoomedCursorMove={handleZoomedCursorMove}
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

                      {powerState === "off" && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.06)_0%,rgba(5,6,8,0.85)_55%,#020305_100%)]"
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
                      className={`pointer-events-none select-none will-change-transform relative w-full h-full origin-[49%_42%] ${
                        isZoomedOut ? "scale-100 opacity-100 top-0" : "scale-[1.5] opacity-0 top-15"
                      }`}
                    >
                      <img
                        src="/media/desk/crtMonitor.png"
                        alt="CRT Monitor"
                        draggable={false}
                        className="w-full h-full pointer-events-none select-none"
                      />
                      <button
                        type="button"
                        onClick={handlePowerToggle}
                        disabled={!isZoomedOut}
                        aria-label={
                          powerState === "off" || powerState === "turning-off"
                            ? "Turn monitor on"
                            : "Turn monitor off"
                        }
                        aria-pressed={powerState === "on" || powerState === "turning-on"}
                        className={`absolute left-[31.35%] top-[82.55%] -translate-x-1/2 -translate-y-1/2 w-[2.9%] aspect-square rounded-full flex items-center justify-center transition-all duration-150 ${
                          isZoomedOut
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
          </div>
      </TransformWrapper>
    </>
  );
}
