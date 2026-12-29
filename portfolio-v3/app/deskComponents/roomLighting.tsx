"use client";

import {
  createContext,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { GlowingHammerSilhouette, useDestruction } from "./destructionMode";

export const TABLE_LAMP_POSITION_CLASS =
  "absolute top-[calc(55%+min(18vw,23vh))] -translate-y-full left-[-25%] w-[45%] aspect-[414/448]";

export interface RoomLightingContextValue {
  isLampOn: boolean;
  isCrtOn: boolean;
  isPowerBarOn: boolean;
  isZoomedOut: boolean;
  toggleLamp: () => void;
  togglePowerBar: () => void;
  togglePcPower: () => void;
}

const RoomLightingContext = createContext<RoomLightingContextValue>({
  isLampOn: true,
  isCrtOn: true,
  isPowerBarOn: true,
  isZoomedOut: false,
  toggleLamp: () => {},
  togglePowerBar: () => {},
  togglePcPower: () => {},
});

export function useRoomLighting(): RoomLightingContextValue {
  return useContext(RoomLightingContext);
}

export function RoomLightingProvider({
  isLampOn,
  isCrtOn,
  isPowerBarOn,
  isZoomedOut,
  onToggleLamp,
  onTogglePowerBar,
  onTogglePcPower,
  children,
}: {
  isLampOn: boolean;
  isCrtOn: boolean;
  isPowerBarOn: boolean;
  isZoomedOut: boolean;
  onToggleLamp: () => void;
  onTogglePowerBar: () => void;
  onTogglePcPower: () => void;
  children: ReactNode;
}) {
  const value = useMemo<RoomLightingContextValue>(
    () => ({
      isLampOn,
      isCrtOn,
      isPowerBarOn,
      isZoomedOut,
      toggleLamp: onToggleLamp,
      togglePowerBar: onTogglePowerBar,
      togglePcPower: onTogglePcPower,
    }),
    [
      isLampOn,
      isCrtOn,
      isPowerBarOn,
      isZoomedOut,
      onToggleLamp,
      onTogglePowerBar,
      onTogglePcPower,
    ]
  );

  return (
    <RoomLightingContext.Provider value={value}>
      <div className="relative w-screen h-screen overflow-hidden bg-[#060d24]">
        {children}
      </div>
    </RoomLightingContext.Provider>
  );
}

function getShadowMaskBackground(isLampOn: boolean, isCrtOn: boolean): string {
  if (!isLampOn && !isCrtOn) {
    // Both lights off: dim but still just light enough to see where to click
    return "rgba(3, 6, 16, 0.78)";
  }
  if (!isLampOn && isCrtOn) {
    // CRT only: weak tight glow lighting just a small area around the monitor
    return "radial-gradient(ellipse 28% 34% at 50% 44%, rgba(3, 6, 16, 0) 0%, rgba(3, 6, 16, 0) 50%, rgba(3, 6, 16, 0.48) 72%, rgba(3, 6, 16, 0.75) 90%, rgba(3, 6, 16, 0.80) 100%)";
  }
  if (isLampOn && !isCrtOn) {
    // Lamp only: warm diffused cone radiating down-right from the left lamp
    return "radial-gradient(ellipse 56% 78% at 30% 60%, rgba(12, 8, 3, 0.04) 0%, rgba(10, 7, 3, 0.18) 38%, rgba(6, 7, 14, 0.52) 70%, rgba(3, 6, 15, 0.76) 100%)";
  }
  // Both lights on: lit room with gentle edge dissipation
  return "radial-gradient(ellipse 68% 82% at 38% 58%, rgba(8, 7, 4, 0) 0%, rgba(6, 7, 12, 0.14) 50%, rgba(4, 6, 15, 0.42) 82%, rgba(3, 6, 15, 0.62) 100%)";
}

export function RoomLightAtmosphere() {
  const { isLampOn, isCrtOn, isPowerBarOn, isZoomedOut, toggleLamp } =
    useRoomLighting();
  const { isActive: isDestructionActive, stages, hitCounts } = useDestruction();
  const isRoomDark = !isLampOn && !isCrtOn;
  const shadowMask = getShadowMaskBackground(isLampOn, isCrtOn);
  const showLeftSpeakerLed = isPowerBarOn && stages.leftspeaker < 2;
  const showRightSpeakerLed = isPowerBarOn && stages.rightspeaker < 2;
  const canToggleLamp = isZoomedOut && !isDestructionActive;
  const leftLedBuckle = isDestructionActive && isZoomedOut && hitCounts.leftspeaker > 0;
  const rightLedBuckle = isDestructionActive && isZoomedOut && hitCounts.rightspeaker > 0;

  return (
    <div
      style={{
        transitionProperty: "opacity",
        transitionTimingFunction: "ease-in-out",
        transitionDuration: isZoomedOut ? "500ms" : "150ms",
        transitionDelay: isZoomedOut ? "0ms" : "1750ms",
      }}
      className={`pointer-events-none select-none absolute inset-0 z-[140] overflow-hidden ${
        isZoomedOut ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* Single lightweight shadow-dissipation filter covering the upper room */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[140]"
        style={{ background: shadowMask }}
      />

      {/* Pure-CSS compositor-animated light glows (zero SVG blur, zero RAF) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[145] overflow-hidden"
      >
        {/* Subtle weak white flicker around the CRT display */}
        {isCrtOn && (
          <div
            className="room-crt-flicker absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 30% 36% at 50% 44%, rgba(225, 238, 255, 0.13) 0%, rgba(210, 228, 255, 0.05) 55%, transparent 100%)",
            }}
          />
        )}

        {/* Warm lamp spotlight beam and bulb hotspot locked to tableLamp */}
        {isLampOn && (
          <div className="relative w-[min(92vw,120vh)] h-full mx-auto">
            <div className={TABLE_LAMP_POSITION_CLASS}>
              {/* Diffused warm spotlight cone aimed along shade direction */}
              <div
                className="room-lamp-ambience pointer-events-none absolute left-[86.7%] top-[28.4%] w-[260%] h-[220%] -translate-x-1/2 -rotate-[34deg] origin-top"
                style={{
                  background:
                    "conic-gradient(from 148deg at 50% 0%, transparent 0deg, rgba(255, 220, 148, 0.28) 20deg, rgba(255, 232, 172, 0.34) 32deg, rgba(255, 210, 132, 0.22) 46deg, transparent 66deg)",
                  maskImage:
                    "radial-gradient(ellipse 62% 88% at 50% 0%, black 0%, rgba(0, 0, 0, 0.65) 42%, transparent 88%)",
                  WebkitMaskImage:
                    "radial-gradient(ellipse 62% 88% at 50% 0%, black 0%, rgba(0, 0, 0, 0.65) 42%, transparent 88%)",
                }}
              />
              {/* Warm bulb hotspot right at the shade opening */}
              <div
                className="room-lamp-ambience pointer-events-none absolute left-[86.7%] top-[28.4%] -translate-x-1/2 -translate-y-1/2 w-[90%] aspect-square rounded-full"
                style={{
                  background:
                    "radial-gradient(circle, rgba(255, 246, 210, 0.42) 0%, rgba(255, 206, 126, 0.18) 32%, rgba(255, 176, 86, 0.05) 60%, transparent 80%)",
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Self-glowing speaker green LEDs layered ABOVE the shadow filter (off when power bar is off or speaker destroyed) */}
      {(showLeftSpeakerLed || showRightSpeakerLed) && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[155] overflow-hidden"
        >
          <div className="relative w-[min(92vw,120vh)] h-full mx-auto">
            {/* Left speaker green LED */}
            {showLeftSpeakerLed && (
              <div className="absolute top-[calc(50%+min(17vw,22vh))] -translate-y-full left-[9%] w-[13.5%] aspect-[403/614]">
                <div
                  key={hitCounts.leftspeaker}
                  className={`relative w-full h-full ${
                    leftLedBuckle ? "destruction-buckle" : ""
                  }`}
                >
                  <div
                    className="absolute left-[51.02%] top-[78.70%] -translate-x-1/2 -translate-y-1/2 w-[3.4%] aspect-square rounded-full bg-[#4dff88]"
                    style={{
                      boxShadow: isRoomDark
                        ? "0 0 6px 2px rgba(77, 255, 136, 0.92), 0 0 18px 6px rgba(34, 197, 94, 0.58)"
                        : "0 0 4px 1px rgba(77, 255, 136, 0.72), 0 0 10px 3px rgba(34, 197, 94, 0.35)",
                    }}
                  />
                  <div
                    className={`absolute left-[51.02%] top-[78.70%] -translate-x-1/2 -translate-y-1/2 w-[26%] aspect-square rounded-full ${
                      isRoomDark ? "opacity-90" : "opacity-50"
                    }`}
                    style={{
                      background:
                        "radial-gradient(circle, rgba(74, 222, 128, 0.5) 0%, rgba(34, 197, 94, 0.14) 45%, transparent 75%)",
                    }}
                  />
                </div>
              </div>
            )}

            {/* Right speaker green LED */}
            {showRightSpeakerLed && (
              <div className="absolute top-[calc(50%+min(17vw,22vh))] -translate-y-full left-[76%] w-[13.2%] aspect-[386/602]">
                <div
                  key={hitCounts.rightspeaker}
                  className={`relative w-full h-full ${
                    rightLedBuckle ? "destruction-buckle" : ""
                  }`}
                >
                  <div
                    className="absolute left-[47.90%] top-[78.62%] -translate-x-1/2 -translate-y-1/2 w-[3.4%] aspect-square rounded-full bg-[#4dff88]"
                    style={{
                      boxShadow: isRoomDark
                        ? "0 0 6px 2px rgba(77, 255, 136, 0.92), 0 0 18px 6px rgba(34, 197, 94, 0.58)"
                        : "0 0 4px 1px rgba(77, 255, 136, 0.72), 0 0 10px 3px rgba(34, 197, 94, 0.35)",
                    }}
                  />
                  <div
                    className={`absolute left-[47.90%] top-[78.62%] -translate-x-1/2 -translate-y-1/2 w-[26%] aspect-square rounded-full ${
                      isRoomDark ? "opacity-90" : "opacity-50"
                    }`}
                    style={{
                      background:
                        "radial-gradient(circle, rgba(74, 222, 128, 0.5) 0%, rgba(34, 197, 94, 0.14) 45%, transparent 75%)",
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Clickable top/head of the lamp (always active when zoomed out, disabled during destruction mode) */}
      <div className="pointer-events-none absolute inset-0 z-[160] overflow-hidden">
        <div className="relative w-[min(92vw,120vh)] h-full mx-auto">
          <div className={TABLE_LAMP_POSITION_CLASS}>
            <button
              type="button"
              onClick={toggleLamp}
              disabled={!canToggleLamp}
              aria-label={isLampOn ? "Turn table lamp off" : "Turn table lamp on"}
              aria-pressed={isLampOn}
              className={`absolute left-[58%] top-[0%] w-[42%] h-[40%] rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/70 ${
                canToggleLamp
                  ? "pointer-events-auto cursor-pointer active:scale-[0.98]"
                  : "pointer-events-none"
              }`}
            />
          </div>
        </div>
      </div>

      {/* Glowing hammer silhouette layered above shadow mask so it stays visible in darkness */}
      <div className="pointer-events-none absolute inset-0 z-[165] overflow-hidden">
        <div className="relative w-[min(92vw,120vh)] h-full mx-auto">
          <GlowingHammerSilhouette />
        </div>
      </div>
    </div>
  );
}
