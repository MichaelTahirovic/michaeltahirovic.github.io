"use client";

import { forwardRef, useImperativeHandle, useRef } from "react";
import CoffeeCups from "./coffeeCups";
import DeskFan from "./deskFan";
import DeskKeyboard from "./deskKeyboard";
import DeskMouse, { type DeskMouseHandle } from "./deskMouse";
import DeskSpeakers from "./deskSpeakers";
import DeskWhiteboard from "./deskWhiteboard";
import FalloutPoster from "./falloutPoster";
import StarWarsPoster from "./starWarsPoster";
import TableLamp from "./tableLamp";

export interface DeskHandle {
  onZoomedCursorMove: (offsetX: number, offsetY: number) => void;
}

const Desk = forwardRef<DeskHandle, { isZoomedOut: boolean }>(function Desk(
  { isZoomedOut },
  ref
) {
  const deskMouseRef = useRef<DeskMouseHandle>(null);

  useImperativeHandle(ref, () => ({
    onZoomedCursorMove: (offsetX: number, offsetY: number) => {
      deskMouseRef.current?.moveTo(offsetX, offsetY);
    },
  }));

  return (
    <>
      <div className="pointer-events-none select-none absolute inset-x-0 top-0 h-[60vh] overflow-hidden">
        <div className="relative w-[min(92vw,120vh)] h-full mx-auto">
          <StarWarsPoster />
          <FalloutPoster />
          <DeskWhiteboard />
        </div>
      </div>
      <div className="absolute bottom-0 w-full h-[40vh] overflow-hidden">
        <img
          src="/media/desk/highResWood.png"
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          className="w-full h-full"
        />
      </div>
      <div className="pointer-events-none select-none absolute inset-0 overflow-hidden">
        <div className="relative w-[min(92vw,120vh)] h-full mx-auto">
          <DeskSpeakers />
          <TableLamp />
          <DeskFan />
          <CoffeeCups />
          <DeskKeyboard
            isZoomedOut={isZoomedOut}
            onRightHandKey={(pose) => deskMouseRef.current?.pressRightKey(pose)}
          />
          <DeskMouse ref={deskMouseRef} isZoomedOut={isZoomedOut} />
        </div>
      </div>
    </>
  );
});

Desk.displayName = "Desk";

export default Desk;
