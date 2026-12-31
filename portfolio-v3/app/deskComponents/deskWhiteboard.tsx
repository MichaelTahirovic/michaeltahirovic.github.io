"use client";

import { useEffect, useRef, useState } from "react";
import { triggerMichaelAiEvent } from "@/app/_computerScreen/utils/michaelAiStore";
import { useCutoutSrc } from "./cutoutImage";
import { useDestruction } from "./destructionMode";
import { usePreview3D } from "./preview3D";
import { useRoomLighting } from "./roomLighting";

const WHITEBOARD_CUTOUT_OPTS = { mode: "border" as const };
const WHITEBOARD_SRCS: Record<0 | 1 | 2, string> = {
  0: "/media/desk/whiteboard.png",
  1: "/media/desk/Stage%201/stage1whiteboard.jpeg",
  2: "/media/desk/Stage%202/stage2whiteboard.jpeg",
};

const BOARD_ROTATE_RAD = (-1 * Math.PI) / 180;
const BOARD_COS = Math.cos(BOARD_ROTATE_RAD);
const BOARD_SIN = Math.sin(BOARD_ROTATE_RAD);

const INITIAL_NOTE_POS = { x: 42, y: 39 };
const MIN_X = 9;
const MAX_X = 59;
const MIN_Y = 12;
const MAX_Y = 44;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export default function DeskWhiteboard() {
  const { isZoomedOut } = useRoomLighting();
  const { open3DPreview } = usePreview3D();
  const { isActive: isDestructionActive, stages, hitCounts, hitObject } =
    useDestruction();

  const stage = stages.whiteboard;
  const cutout = useCutoutSrc(
    stage > 0 ? WHITEBOARD_SRCS[stage] : null,
    WHITEBOARD_CUTOUT_OPTS
  );
  const boardSrc = stage > 0 ? cutout ?? WHITEBOARD_SRCS[0] : WHITEBOARD_SRCS[0];
  const canSmash = isDestructionActive && isZoomedOut;
  const allowNormalUi = isZoomedOut && !isDestructionActive;

  const boardRef = useRef<HTMLDivElement>(null);
  const noteRef = useRef<HTMLDivElement>(null);
  const posRef = useRef({ x: INITIAL_NOTE_POS.x, y: INITIAL_NOTE_POS.y });
  const didRevealSecretRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!isDragging) return;
    const prevCursor = document.body.style.cursor;
    document.body.style.cursor = "grabbing";
    return () => {
      document.body.style.cursor = prevCursor;
    };
  }, [isDragging]);

  const handleNotePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!allowNormalUi) return;
    const board = boardRef.current;
    const note = noteRef.current;
    if (!board || !note) return;

    e.preventDefault();
    e.stopPropagation();

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const startX = posRef.current.x;
    const startY = posRef.current.y;
    const boardW = board.offsetWidth || 1;
    const boardH = board.offsetHeight || 1;

    setIsDragging(true);

    const handleMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startClientX;
      const dy = ev.clientY - startClientY;

      // Inverse-rotate pointer delta to match the whiteboard's +1deg tilt
      const localDx = dx * BOARD_COS - dy * BOARD_SIN;
      const localDy = dx * BOARD_SIN + dy * BOARD_COS;

      const nextX = clamp(startX + (localDx / boardW) * 100, MIN_X, MAX_X);
      const nextY = clamp(startY + (localDy / boardH) * 100, MIN_Y, MAX_Y);

      posRef.current.x = nextX;
      posRef.current.y = nextY;

      if (noteRef.current) {
        noteRef.current.style.left = `${nextX.toFixed(2)}%`;
        noteRef.current.style.top = `${nextY.toFixed(2)}%`;
      }

      if (
        !didRevealSecretRef.current &&
        (Math.abs(nextX - INITIAL_NOTE_POS.x) > 10 ||
          Math.abs(nextY - INITIAL_NOTE_POS.y) > 14)
      ) {
        didRevealSecretRef.current = true;
        triggerMichaelAiEvent("secret-whiteboard-note");
      }
    };

    const handleEnd = () => {
      setIsDragging(false);
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleEnd);
      window.removeEventListener("pointercancel", handleEnd);
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleEnd);
    window.addEventListener("pointercancel", handleEnd);
  };

  const handleTeddyPreview = (
    target: HTMLElement
  ) => {
    if (!allowNormalUi) return;
    const rect = target.getBoundingClientRect();
    open3DPreview({
      id: "teddy-photo",
      title: "Teddy",
      width: 340,
      height: 453,
      depth: 4,
      edgeColor: "#e6e1d6",
      soundEffect: "/soundEffects/oxidvideos-page-flip-1-178322.mp3",
      soundStartOffset: 0.65,
      initialRotation: { x: -4, y: 10 },
      originRect: {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
      },
      front: (
        <div className="relative w-full h-full bg-[#f8f6f1] p-[4.1cqw] border border-black/10 shadow-[0_24px_55px_rgba(0,0,0,0.55)]">
          <div className="relative w-full h-full overflow-hidden">
            <img
              src="/media/desk/teddy.jpg"
              alt="Teddy"
              draggable={false}
              decoding="async"
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 max-w-none w-[133.34%] h-full object-cover pointer-events-none select-none"
            />
          </div>
        </div>
      ),
      back: (
        <div
          className="relative flex flex-col items-center justify-center w-full h-full border border-black/10 bg-[#f1ede4] p-[9.4cqw] shadow-[0_24px_55px_rgba(0,0,0,0.55)]"
          style={{
            backgroundImage:
              "radial-gradient(ellipse at center, rgba(255,255,255,0.45) 0%, rgba(210,198,175,0.22) 100%)",
          }}
        >
          <span
            aria-hidden="true"
            className="absolute top-[7cqw] inset-x-0 text-center text-[2.95cqw] tracking-[0.28em] uppercase text-neutral-500/30 font-mono"
          >
            Photo Paper
          </span>
          <p className="font-handwriting text-[8.8cqw] leading-tight text-center text-[#1e293b]/90 -rotate-[2.5deg]">
            My goodest boy, Teddy
          </p>
          <span
            aria-hidden="true"
            className="absolute bottom-[7cqw] inset-x-0 text-center text-[2.95cqw] tracking-[0.28em] uppercase text-neutral-500/30 font-mono"
          >
            Photo Paper
          </span>
        </div>
      ),
    });
  };

  return (
    <div
      ref={boardRef}
      className="absolute top-[10%] left-[78%] w-[48%] aspect-[6029/4125] rotate-[1deg] origin-[0%_0%] pointer-events-none select-none"
      style={{ containerType: "inline-size" }}
    >
      <div
        key={hitCounts.whiteboard}
        className={`relative w-full h-full ${
          canSmash && hitCounts.whiteboard > 0 ? "destruction-buckle" : ""
        }`}
      >
        <img
          src={boardSrc}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          className="w-full h-full object-contain pointer-events-none select-none"
        />

        {stage < 2 && (
          <>
            {/* To-Do list (top-left, dark blue dry-erase marker) */}
            <div className="absolute top-[15%] left-[12%] -rotate-[1.5deg] font-handwriting leading-[1.08] text-[#1b365d]/85 pointer-events-none select-none">
              <div className="text-[5.2cqw] font-bold border-b border-[#1b365d]/70 inline-block mb-[1.2cqw]">
                To-Do:
              </div>
              <ul className="text-[4cqw] font-medium space-y-[0.3cqw]">
                <li>- Make awesome website</li>
                <li>- Catch rare fish</li>
                <li>- Apply to jobs</li>
                <li>- Build Rome in a day</li>
              </ul>
            </div>

            {/* How to make money text */}
            <div className="absolute top-[59%] left-[12%] -rotate-[-1deg] font-handwriting text-[3.8cqw] font-medium text-green-800 pointer-events-none select-none">
              How to make a<br/>bunch of money?? $$
            </div>

            {/* Hidden text underneath the sticky note for destruction mode*/}
            <div className="absolute top-[56%] left-[47%] -rotate-[2deg] font-handwriting text-[3.8cqw] font-medium text-[#374151]/85 pointer-events-none select-none">
              hammertime
            </div>

            {/* Taped photo of Teddy (upper-right) — click for 3D Preview */}
            <div
              role="button"
              tabIndex={allowNormalUi ? 0 : -1}
              aria-label="Inspect Teddy photo in 3D"
              onClick={(e) => {
                e.stopPropagation();
                handleTeddyPreview(e.currentTarget);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  e.stopPropagation();
                  handleTeddyPreview(e.currentTarget);
                }
              }}
              className={`absolute top-[13%] left-[78%] w-[16.5%] aspect-[3/4] rotate-[3deg] transition-transform duration-150 select-none ${
                allowNormalUi
                  ? "pointer-events-auto cursor-pointer hover:scale-[1.05] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/80"
                  : "pointer-events-none"
              }`}
            >
              <div className="relative w-full h-full bg-[#f8f7f4] p-[0.6cqw] border border-black/10 shadow-[0_2px_5px_rgba(0,0,0,0.18)]">
                <div className="relative w-full h-full overflow-hidden">
                  <img
                    src="/media/desk/teddy.jpg"
                    alt="Teddy"
                    draggable={false}
                    decoding="async"
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 max-w-none w-[133.34%] h-full object-cover pointer-events-none select-none"
                  />
                </div>
              </div>
              {/* Diagonal tape strips across top-left and top-right corners */}
              <img
                src="/media/desk/tape.png"
                alt=""
                aria-hidden="true"
                draggable={false}
                decoding="async"
                className="absolute -top-[14%] right-[18%] w-[44%] h-auto -scale-x-100 rotate-[45deg] pointer-events-none select-none"
              />
            </div>

            {/* Draggable sticky note holding the Shopping List */}
            <div
              ref={noteRef}
              role="presentation"
              onPointerDown={handleNotePointerDown}
              style={{
                left: `${INITIAL_NOTE_POS.x}%`,
                top: `${INITIAL_NOTE_POS.y}%`,
              }}
              className={`absolute w-[32%] aspect-square rotate-[1.5deg] origin-center transition-transform duration-150 ${
                isDragging ? "scale-[1.03]" : "scale-100"
              } ${
                allowNormalUi
                  ? "pointer-events-auto cursor-grab active:cursor-grabbing touch-none"
                  : "pointer-events-none"
              }`}
            >
              <img
                src="/media/desk/stickynote.png"
                alt="Shopping list sticky note"
                draggable={false}
                decoding="async"
                className="w-full h-full object-contain pointer-events-none select-none"
              />
              <div className="absolute top-[24%] left-[15%] right-[13%] font-handwriting leading-[1.06] text-[#1b2416]/90 pointer-events-none select-none">
                <div className="text-[3.7cqw] font-bold border-b border-[#1b2416]/60 inline-block mb-[0.7cqw]">
                  Shopping List:
                </div>
                <ul className="text-[3.1cqw] font-medium space-y-[0.2cqw]">
                  <li>- Loaf of bread</li>
                  <li>- Container of milk</li>
                  <li>- Joe Dirt DVD</li>
                </ul>
              </div>
            </div>
          </>
        )}
      </div>

      {canSmash && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            hitObject("whiteboard", e.clientX, e.clientY);
          }}
          aria-label="Smash whiteboard"
          className="absolute inset-0 z-20 bg-transparent border-0 p-0 pointer-events-auto cursor-pointer focus:outline-none"
        />
      )}
    </div>
  );
}
