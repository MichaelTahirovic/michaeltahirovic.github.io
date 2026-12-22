"use client";

import DeskLegs from "./deskLegs";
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
  const { isLampOn, isCrtOn } = useRoomLighting();
  const isRoomDark = !isLampOn && !isCrtOn;
  const shadowMask = getUnderDeskShadowMask(isLampOn, isCrtOn);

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
          <MessyCables />
          <DimensionPc />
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

      {/* Un-darkened self-glowing indicator LEDs layered ABOVE the shadow filter */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[30] overflow-hidden"
      >
        <div className="relative w-[min(92vw,120vh)] h-full mx-auto">
          {/* Power bar indicator LEDs locked to MessyCables box */}
          <div className="absolute top-[30vh] left-[30%] -translate-x-1/2 h-[70vh] aspect-[640/480]">
            {/* Red power switch light */}
            <div
              className="absolute left-[41.71%] top-[73.17%] -translate-x-1/2 -translate-y-1/2 w-[1.4%] aspect-[1/1.5] rounded-[2px] bg-[#ff3b3b]"
              style={{
                boxShadow: isRoomDark
                  ? "0 0 8px 3px rgba(255, 59, 59, 0.92), 0 0 24px 9px rgba(239, 68, 68, 0.58)"
                  : "0 0 5px 2px rgba(255, 59, 59, 0.72), 0 0 14px 4px rgba(239, 68, 68, 0.36)",
              }}
            />
            <div
              className={`absolute left-[41.71%] top-[73.17%] -translate-x-1/2 -translate-y-1/2 w-[14%] aspect-square rounded-full ${
                isRoomDark ? "opacity-90" : "opacity-50"
              }`}
              style={{
                background:
                  "radial-gradient(circle, rgba(255, 72, 72, 0.52) 0%, rgba(220, 38, 38, 0.16) 45%, transparent 75%)",
              }}
            />
          </div>

          {/* Dimension PC power button center green LED locked to DimensionPc box */}
          <div className="absolute bottom-[9vh] right-[-12%] h-[62vh] aspect-[475/952]">
            <div
              className="absolute left-[50.29%] top-[66.53%] -translate-x-1/2 -translate-y-1/2 w-[3.2%] aspect-square rounded-full bg-[#4dff88]"
              style={{
                boxShadow: isRoomDark
                  ? "0 0 6px 2px rgba(77, 255, 136, 0.92), 0 0 20px 7px rgba(34, 197, 94, 0.58)"
                  : "0 0 4px 1px rgba(77, 255, 136, 0.72), 0 0 11px 3px rgba(34, 197, 94, 0.36)",
              }}
            />
            <div
              className={`absolute left-[50.29%] top-[66.53%] -translate-x-1/2 -translate-y-1/2 w-[26%] aspect-square rounded-full ${
                isRoomDark ? "opacity-90" : "opacity-50"
              }`}
              style={{
                background:
                  "radial-gradient(circle, rgba(74, 222, 128, 0.52) 0%, rgba(34, 197, 94, 0.14) 45%, transparent 75%)",
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
