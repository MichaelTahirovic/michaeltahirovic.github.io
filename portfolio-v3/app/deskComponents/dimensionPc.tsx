"use client";

import { useCutoutSrc } from "./cutoutImage";
import { useDestruction } from "./destructionMode";

const PC_CUTOUT_OPTS = { mode: "border" as const };
const PC_SRCS: Record<0 | 1 | 2, string> = {
  0: "/media/desk/dimensionpc.png",
  1: "/media/desk/Stage%201/stage1dimensionpc.jpeg",
  2: "/media/desk/Stage%202/stage2dimensionpc.jpeg",
};

export default function DimensionPc({
  isUnderDesk = false,
}: {
  isUnderDesk?: boolean;
}) {
  const { isActive, isZoomedOut, stages, hitCounts, hitObject } =
    useDestruction();

  const stage = stages.dimensionpc;
  const cutout = useCutoutSrc(stage > 0 ? PC_SRCS[stage] : null, PC_CUTOUT_OPTS);
  const src = stage > 0 ? cutout ?? PC_SRCS[0] : PC_SRCS[0];
  const canSmash = isActive && isZoomedOut && isUnderDesk;

  return (
    <div className="absolute bottom-[9vh] right-[-12%] h-[62vh] aspect-[475/952] pointer-events-none select-none">
      <div
        key={hitCounts.dimensionpc}
        className={`relative w-full h-full ${
          canSmash && hitCounts.dimensionpc > 0 ? "destruction-buckle" : ""
        }`}
      >
        <img
          src={src}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          className="block w-full h-full object-contain pointer-events-none select-none"
        />
      </div>

      {canSmash && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            hitObject("dimensionpc", e.clientX, e.clientY);
          }}
          aria-label="Smash Dimension PC"
          className="absolute inset-0 z-[40] bg-transparent border-0 p-0 pointer-events-auto cursor-pointer focus:outline-none"
        />
      )}
    </div>
  );
}
