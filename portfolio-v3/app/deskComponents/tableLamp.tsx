"use client";

import { useCutoutSrc } from "./cutoutImage";
import { useDestruction } from "./destructionMode";
import { TABLE_LAMP_POSITION_CLASS, useRoomLighting } from "./roomLighting";

const LAMP_CUTOUT_OPTS = { mode: "border" as const };
const LAMP_SRCS: Record<0 | 1 | 2, string> = {
  0: "/media/desk/tableLamp.png",
  1: "/media/desk/Stage%201/stage1desklamp.jpeg",
  2: "/media/desk/Stage%202/stage2desklamp.jpeg",
};

export default function TableLamp() {
  const { isLampOn } = useRoomLighting();
  const { isActive, isZoomedOut, stages, hitCounts, hitObject } =
    useDestruction();

  const stage = stages.desklamp;
  const cutout = useCutoutSrc(stage > 0 ? LAMP_SRCS[stage] : null, LAMP_CUTOUT_OPTS);
  const src = stage > 0 ? cutout ?? LAMP_SRCS[0] : LAMP_SRCS[0];
  const canSmash = isActive && isZoomedOut;

  return (
    <div
      className={`${TABLE_LAMP_POSITION_CLASS} z-[4] pointer-events-none select-none`}
    >
      <div
        key={hitCounts.desklamp}
        className={`relative w-full h-full ${
          canSmash && hitCounts.desklamp > 0 ? "destruction-buckle" : ""
        }`}
      >
        <img
          src={src}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          className={`w-full h-full object-contain pointer-events-none select-none ${
            stage === 2 ? "-translate-x-[14%] translate-y-[8%]" : ""
          }`}
        />

        {/* Inner warm bulb glint inside the shade rim when lit */}
        {isLampOn && stage < 2 && (
          <div
            aria-hidden="true"
            className="room-lamp-ambience absolute left-[86.7%] top-[28.4%] -translate-x-1/2 -translate-y-1/2 w-[32%] aspect-[1.6/1] -rotate-[34deg] rounded-full pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at center, rgba(255, 250, 224, 0.92) 0%, rgba(255, 214, 138, 0.48) 45%, transparent 80%)",
            }}
          />
        )}
      </div>

      {canSmash && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            hitObject("desklamp", e.clientX, e.clientY);
          }}
          aria-label="Smash desk lamp"
          className={`absolute z-10 bg-transparent border-0 p-0 pointer-events-auto cursor-pointer focus:outline-none ${
            stage === 2
              ? "left-[-6%] top-[28%] w-[86%] h-[68%]"
              : "left-[24%] top-[2%] w-[72%] h-[96%]"
          }`}
        />
      )}
    </div>
  );
}
