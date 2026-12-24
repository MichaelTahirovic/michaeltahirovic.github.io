"use client";

import { useCutoutSrc } from "./cutoutImage";
import { useDestruction } from "./destructionMode";

const SPEAKER_CUTOUT_OPTS = { mode: "border" as const };

const LEFT_SPEAKER_SRCS: Record<0 | 1 | 2, string> = {
  0: "/media/desk/leftspeaker.png",
  1: "/media/desk/Stage%201/stage1leftspeaker.jpeg",
  2: "/media/desk/Stage%202/stage2leftspeaker.jpeg",
};

const RIGHT_SPEAKER_SRCS: Record<0 | 1 | 2, string> = {
  0: "/media/desk/rightspeaker.png",
  1: "/media/desk/Stage%201/stage1rightspeaker.jpeg",
  2: "/media/desk/Stage%202/stage2rightspeaker.jpeg",
};

export default function DeskSpeakers() {
  const { isActive, isZoomedOut, stages, hitCounts, hitObject } =
    useDestruction();

  const leftStage = stages.leftspeaker;
  const rightStage = stages.rightspeaker;

  const leftCutout = useCutoutSrc(
    leftStage > 0 ? LEFT_SPEAKER_SRCS[leftStage] : null,
    SPEAKER_CUTOUT_OPTS
  );
  const rightCutout = useCutoutSrc(
    rightStage > 0 ? RIGHT_SPEAKER_SRCS[rightStage] : null,
    SPEAKER_CUTOUT_OPTS
  );

  const leftSrc = leftStage > 0 ? leftCutout ?? LEFT_SPEAKER_SRCS[0] : LEFT_SPEAKER_SRCS[0];
  const rightSrc =
    rightStage > 0 ? rightCutout ?? RIGHT_SPEAKER_SRCS[0] : RIGHT_SPEAKER_SRCS[0];

  const canSmash = isActive && isZoomedOut;

  return (
    <>
      <div className="absolute top-[calc(50%+min(17vw,22vh))] -translate-y-full left-[9%] z-[8] w-[13.5%] pointer-events-none select-none">
        <div
          key={hitCounts.leftspeaker}
          className={
            canSmash && hitCounts.leftspeaker > 0 ? "destruction-buckle" : ""
          }
        >
          <img
            src={leftSrc}
            alt=""
            aria-hidden="true"
            draggable={false}
            decoding="async"
            className="block w-full h-auto object-contain pointer-events-none select-none"
          />
        </div>
        {canSmash && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              hitObject("leftspeaker", e.clientX, e.clientY);
            }}
            aria-label="Smash left speaker"
            className="absolute inset-0 z-10 bg-transparent border-0 p-0 pointer-events-auto cursor-pointer focus:outline-none"
          />
        )}
      </div>

      <div className="absolute top-[calc(50%+min(17vw,22vh))] -translate-y-full left-[76%] z-[8] w-[13.2%] pointer-events-none select-none">
        <div
          key={hitCounts.rightspeaker}
          className={
            canSmash && hitCounts.rightspeaker > 0 ? "destruction-buckle" : ""
          }
        >
          <img
            src={rightSrc}
            alt=""
            aria-hidden="true"
            draggable={false}
            decoding="async"
            className="block w-full h-auto object-contain pointer-events-none select-none"
          />
        </div>
        {canSmash && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              hitObject("rightspeaker", e.clientX, e.clientY);
            }}
            aria-label="Smash right speaker"
            className="absolute inset-0 z-10 bg-transparent border-0 p-0 pointer-events-auto cursor-pointer focus:outline-none"
          />
        )}
      </div>
    </>
  );
}
