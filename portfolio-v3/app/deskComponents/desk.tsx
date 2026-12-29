"use client";

import { forwardRef, useImperativeHandle, useRef } from "react";
import CoffeeCups from "./coffeeCups";
import DeskFan from "./deskFan";
import DeskKeyboard from "./deskKeyboard";
import DeskMouse, { type DeskMouseHandle } from "./deskMouse";
import DeskSpeakers from "./deskSpeakers";
import DeskWhiteboard from "./deskWhiteboard";
import { DeskHammer, useDestruction } from "./destructionMode";
import FalloutPoster from "./falloutPoster";
import StarWarsPoster from "./starWarsPoster";
import TableLamp from "./tableLamp";

export interface DeskHandle {
  onZoomedCursorMove: (offsetX: number, offsetY: number) => void;
}

const DESK_TEXTURES: Record<0 | 1 | 2, string> = {
  0: "/media/desk/highResWood.png",
  1: "/media/desk/Stage%201/stage1desk.jpeg",
  2: "/media/desk/Stage%202/stage2desk.jpeg",
};

const Desk = forwardRef<DeskHandle, { isZoomedOut: boolean }>(function Desk(
  { isZoomedOut },
  ref
) {
  const deskMouseRef = useRef<DeskMouseHandle>(null);
  const { isActive, stages, hitCounts, repairNonce, hitObject } =
    useDestruction();

  useImperativeHandle(ref, () => ({
    onZoomedCursorMove: (offsetX: number, offsetY: number) => {
      deskMouseRef.current?.moveTo(offsetX, offsetY);
    },
  }));

  const deskStage = stages.desk;
  const deskHit = hitCounts.desk;
  const canSmash = isActive && isZoomedOut;

  return (
    <>
      <div className="pointer-events-none select-none absolute inset-x-0 top-0 z-[5] h-[60vh] overflow-hidden">
        <div className="relative w-[min(92vw,120vh)] h-full mx-auto">
          <StarWarsPoster />
          <FalloutPoster />
          <DeskWhiteboard />
        </div>
      </div>
      <div className="absolute bottom-0 z-[10] w-full h-[40vh] overflow-hidden">
        <div
          key={deskHit}
          className={`relative w-full h-full ${
            canSmash && deskHit > 0 ? "destruction-buckle" : ""
          }`}
        >
          <img
            src={DESK_TEXTURES[deskStage]}
            alt=""
            aria-hidden="true"
            draggable={false}
            decoding="async"
            className={`w-full h-full ${deskStage > 0 ? "object-cover" : ""}`}
          />
        </div>
        {canSmash && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              hitObject("desk", e.clientX, e.clientY);
            }}
            aria-label="Smash desk"
            className="absolute inset-0 z-[5] bg-transparent border-0 p-0 cursor-pointer pointer-events-auto focus:outline-none"
          />
        )}
      </div>
      <div className="pointer-events-none select-none absolute inset-0 z-[20] overflow-hidden">
        <div className="relative w-[min(92vw,120vh)] h-full mx-auto">
          <DeskSpeakers />
          <TableLamp />
          <DeskFan key={`fan-${repairNonce}`} />
          <CoffeeCups key={`cups-${repairNonce}`} />
          <DeskKeyboard
            isZoomedOut={isZoomedOut}
            onRightHandKey={(pose) => deskMouseRef.current?.pressRightKey(pose)}
          />
          <DeskMouse ref={deskMouseRef} isZoomedOut={isZoomedOut} />
          <DeskHammer />
        </div>
      </div>
    </>
  );
});

Desk.displayName = "Desk";

export default Desk;
