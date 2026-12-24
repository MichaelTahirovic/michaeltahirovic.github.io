"use client";

import DeskLegs from "./deskLegs";
import { useDestruction } from "./destructionMode";
import DimensionPc from "./dimensionPc";
import GarbageBin from "./garbageBin";
import MessyCables from "./messyCables";
import RockBandGuitar from "./rockBandGuitar";
import { useRoomLighting } from "./roomLighting";

function getUnderDeskShadowMask(isLampOn: boolean, isCrtOn: boolean): string {
  if (!isLampOn && !isCrtOn) {
    return "rgba(3, 6, 15, 0.80)";
  }
  if (!isLampOn && isCrtOn) {
    // Only a faint, tight indirect glow beneath the desk when only the CRT is on
    return "radial-gradient(ellipse 38% 42% at 50% 10%, rgba(4, 7, 16, 0.50) 0%, rgba(3, 6, 15, 0.72) 52%, rgba(3, 6, 15, 0.82) 100%)";
  }
  if (isLampOn && !isCrtOn) {
    return "radial-gradient(ellipse 56% 72% at 28% 36%, rgba(10, 7, 3, 0.24) 0%, rgba(6, 7, 14, 0.52) 58%, rgba(3, 6, 15, 0.78) 100%)";
  }
  return "radial-gradient(ellipse 68% 82% at 38% 34%, rgba(8, 7, 4, 0.16) 0%, rgba(5, 7, 14, 0.44) 60%, rgba(3, 6, 15, 0.70) 100%)";
}

export default function UnderDesk({
  isUnderDesk = false,
}: {
  isUnderDesk?: boolean;
}) {
  const { isLampOn, isCrtOn, isPowerBarOn, togglePowerBar, togglePcPower } =
    useRoomLighting();
  const { isActive: isDestructionActive, stages, hitCounts } = useDestruction();
  const isRoomDark = !isLampOn && !isCrtOn;
  const shadowMask = getUnderDeskShadowMask(isLampOn, isCrtOn);
  const showPcLed = isPowerBarOn && isCrtOn && stages.dimensionpc < 2;
  const allowControls = isUnderDesk && !isDestructionActive;
  const cableBuckle = isDestructionActive && isUnderDesk && hitCounts.messycables > 0;
  const pcBuckle = isDestructionActive && isUnderDesk && hitCounts.dimensionpc > 0;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-blue-900 pointer-events-none select-none">
      {/* Back wall texture */}
      <img
        src="/media/desk/blueWall.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        className="absolute inset-x-0 top-0 w-full h-[68vh] opacity-5 object-cover"
      />
      {/* Under-desk ambient wall shadow */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[68vh] bg-gradient-to-b from-black/45 via-black/15 to-transparent"
      />

      {/* Baseboard wall trim */}
      <img
        src="/media/desk/walltrim.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        className="absolute inset-x-0 top-[62vh] w-full h-[6.5vh] object-cover"
      />

      {/* Carpet floor */}
      <div className="absolute inset-x-0 top-[67.5vh] bottom-0">
        <img
          src="/media/desk/carpet.jpg"
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          className="w-full h-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/10 to-transparent"
        />
      </div>

      {/* Centered under-desk items */}
      <div className="relative w-[min(92vw,120vh)] h-full mx-auto">
        <div className="z-2">
          <MessyCables isUnderDesk={isUnderDesk} />
          <DimensionPc isUnderDesk={isUnderDesk} />
          <RockBandGuitar isUnderDesk={isUnderDesk} />
        </div>
        <DeskLegs />
      </div>

      {/* Interactive physics garbage bin and paper balls */}
      <GarbageBin isActive={isUnderDesk} />

      {/* Wooden desk underside lip */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 z-20 h-[4.5vh] border-b-2 border-black/60 shadow-[0_8px_18px_rgba(0,0,0,0.55)]"
        style={{
          backgroundImage: "url('/media/desk/highResWood.png')",
          backgroundSize: "cover",
          backgroundPosition: "center bottom",
          filter: "brightness(0.72)",
        }}
      />

      {/* Single lightweight shadow-dissipation filter for the under-desk area */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[25]"
        style={{ background: shadowMask }}
      />

      {/* Interactive self-glowing indicator LEDs & power buttons layered ABOVE the shadow filter */}
      <div className="pointer-events-none absolute inset-0 z-[30] overflow-hidden">
        <div className="relative w-[min(92vw,120vh)] h-full mx-auto">
          {/* Power bar master switch & red LED locked to MessyCables box */}
          <div className="absolute top-[30vh] left-[30%] -translate-x-1/2 h-[70vh] aspect-[640/480]">
            <div
              key={hitCounts.messycables}
              className={`relative w-full h-full ${
                cableBuckle ? "destruction-buckle" : ""
              }`}
            >
              {isPowerBarOn && (
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute left-[41.71%] top-[73.17%] -translate-x-1/2 -translate-y-1/2 w-[14%] aspect-square rounded-full ${
                    isRoomDark ? "opacity-90" : "opacity-50"
                  }`}
                  style={{
                    background:
                      "radial-gradient(circle, rgba(255, 72, 72, 0.52) 0%, rgba(220, 38, 38, 0.16) 45%, transparent 75%)",
                  }}
                />
              )}
              <button
                type="button"
                onClick={togglePowerBar}
                disabled={!allowControls}
                aria-label={isPowerBarOn ? "Turn power bar off" : "Turn power bar on"}
                aria-pressed={isPowerBarOn}
                className={`absolute left-[41.71%] top-[73.17%] -translate-x-1/2 -translate-y-1/2 w-[4.5%] aspect-square rounded-full flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-red-300/80 ${
                  allowControls
                    ? "pointer-events-auto cursor-pointer active:scale-95"
                    : "pointer-events-none"
                }`}
              >
                {stages.messycables < 2 && (
                  <span
                    aria-hidden="true"
                    className={`w-[31%] aspect-[1/1.5] rounded-[2px] transition-all duration-150 ${
                      isPowerBarOn
                        ? "bg-[#ff3b3b]"
                        : "bg-[#3a1212] border border-red-950/80"
                    }`}
                    style={{
                      boxShadow: isPowerBarOn
                        ? isRoomDark
                          ? "0 0 8px 3px rgba(255, 59, 59, 0.92), 0 0 24px 9px rgba(239, 68, 68, 0.58)"
                          : "0 0 5px 2px rgba(255, 59, 59, 0.72), 0 0 14px 4px rgba(239, 68, 68, 0.36)"
                        : "none",
                    }}
                  />
                )}
              </button>
            </div>
          </div>

          {/* Dimension PC power button (linked to CRT monitor power) locked to DimensionPc box */}
          <div className="absolute bottom-[9vh] right-[-12%] h-[62vh] aspect-[475/952]">
            <div
              key={hitCounts.dimensionpc}
              className={`relative w-full h-full ${
                pcBuckle ? "destruction-buckle" : ""
              }`}
            >
              {showPcLed && (
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute left-[50.29%] top-[66.53%] -translate-x-1/2 -translate-y-1/2 w-[26%] aspect-square rounded-full ${
                    isRoomDark ? "opacity-90" : "opacity-50"
                  }`}
                  style={{
                    background:
                      "radial-gradient(circle, rgba(74, 222, 128, 0.52) 0%, rgba(34, 197, 94, 0.14) 45%, transparent 75%)",
                  }}
                />
              )}
              <button
                type="button"
                onClick={togglePcPower}
                disabled={!allowControls}
                aria-label={
                  isCrtOn
                    ? "Turn Dimension PC and monitor off"
                    : "Turn Dimension PC and monitor on"
                }
                aria-pressed={isCrtOn}
                className={`absolute left-[50.29%] top-[66.53%] -translate-x-1/2 -translate-y-1/2 w-[11%] aspect-square rounded-full flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/80 ${
                  allowControls
                    ? "pointer-events-auto cursor-pointer active:scale-95"
                    : "pointer-events-none"
                }`}
              >
                {stages.dimensionpc < 2 && (
                  <span
                    aria-hidden="true"
                    className={`w-[29%] aspect-square rounded-full transition-all duration-150 ${
                      showPcLed ? "bg-[#4dff88]" : "bg-[#102618]"
                    }`}
                    style={{
                      boxShadow: showPcLed
                        ? isRoomDark
                          ? "0 0 6px 2px rgba(77, 255, 136, 0.92), 0 0 20px 7px rgba(34, 197, 94, 0.58)"
                          : "0 0 4px 1px rgba(77, 255, 136, 0.72), 0 0 11px 3px rgba(34, 197, 94, 0.36)"
                        : "none",
                    }}
                  />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
