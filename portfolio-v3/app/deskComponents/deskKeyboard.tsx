"use client";

import { useEffect, useRef } from "react";
import { useCutoutSrc } from "./cutoutImage";
import { useDestruction } from "./destructionMode";

const KEYBOARD_CUTOUT_OPTS = { mode: "border" as const };
const KEYBOARD_SRCS: Record<0 | 1 | 2, string> = {
  0: "/media/desk/keyboard.png",
  1: "/media/desk/Stage%201/stage1keyboard.jpeg",
  2: "/media/desk/Stage%202/stage2keyboard.jpeg",
};

export interface KeyboardHandPose {
  xPct: number;
  yPct: number;
  rotDeg: number;
}

interface KeyAssignment extends KeyboardHandPose {
  hand: "left" | "right";
}

interface KeyRowSpec {
  leftCodes: readonly string[];
  rightCodes: readonly string[];
  yPct: number;
  leftMinX: number;
  leftMaxX: number;
  rightMinX: number;
  rightMaxX: number;
}

const KEY_ROWS: readonly KeyRowSpec[] = [
  // Row 0: Function row
  {
    leftCodes: ["Escape", "F1", "F2", "F3", "F4", "F5", "F6"],
    rightCodes: ["F7", "F8", "F9", "F10", "F11", "F12"],
    yPct: -24,
    leftMinX: -12,
    leftMaxX: 56,
    rightMinX: -185,
    rightMaxX: -94,
  },
  // Row 1: Number row
  {
    leftCodes: ["Backquote", "Digit1", "Digit2", "Digit3", "Digit4", "Digit5"],
    rightCodes: ["Digit6", "Digit7", "Digit8", "Digit9", "Digit0", "Minus", "Equal", "Backspace"],
    yPct: -19,
    leftMinX: -12,
    leftMaxX: 50,
    rightMinX: -185,
    rightMaxX: -92,
  },
  // Row 2: Top letter row
  {
    leftCodes: ["Tab", "KeyQ", "KeyW", "KeyE", "KeyR", "KeyT"],
    rightCodes: ["KeyY", "KeyU", "KeyI", "KeyO", "KeyP", "BracketLeft", "BracketRight", "Backslash"],
    yPct: -13,
    leftMinX: -10,
    leftMaxX: 54,
    rightMinX: -182,
    rightMaxX: -92,
  },
  // Row 3: Home row
  {
    leftCodes: ["CapsLock", "KeyA", "KeyS", "KeyD", "KeyF", "KeyG"],
    rightCodes: ["KeyH", "KeyJ", "KeyK", "KeyL", "Semicolon", "Quote", "Enter"],
    yPct: -2,
    leftMinX: -10,
    leftMaxX: 58,
    rightMinX: -180,
    rightMaxX: -92,
  },
  // Row 4: Bottom letter row
  {
    leftCodes: ["ShiftLeft", "KeyZ", "KeyX", "KeyC", "KeyV", "KeyB"],
    rightCodes: ["KeyN", "KeyM", "Comma", "Period", "Slash", "ShiftRight"],
    yPct: 6,
    leftMinX: -10,
    leftMaxX: 60,
    rightMinX: -176,
    rightMaxX: -92,
  },
];

const KEY_POSE_MAP: Record<string, KeyAssignment> = (() => {
  const map: Record<string, KeyAssignment> = {};

  KEY_ROWS.forEach((row) => {
    const leftDenom = Math.max(1, row.leftCodes.length - 1);
    row.leftCodes.forEach((code, idx) => {
      const t = idx / leftDenom;
      map[code] = {
        hand: "left",
        xPct: row.leftMinX + t * (row.leftMaxX - row.leftMinX),
        yPct: row.yPct,
        rotDeg: -4 + t * 7,
      };
    });

    const rightDenom = Math.max(1, row.rightCodes.length - 1);
    row.rightCodes.forEach((code, idx) => {
      const t = idx / rightDenom;
      map[code] = {
        hand: "right",
        xPct: row.rightMinX + t * (row.rightMaxX - row.rightMinX),
        yPct: row.yPct,
        rotDeg: -6 + t * 8,
      };
    });
  });

  // Bottom modifier row & spacebar
  map.ControlLeft = { hand: "left", xPct: -10, yPct: 12, rotDeg: -4 };
  map.MetaLeft = { hand: "left", xPct: 4, yPct: 12, rotDeg: -3 };
  map.AltLeft = { hand: "left", xPct: 18, yPct: 12, rotDeg: -2 };
  map.Space = { hand: "left", xPct: 46, yPct: 14, rotDeg: 1.5 };
  map.AltRight = { hand: "right", xPct: -140, yPct: 12, rotDeg: -2 };
  map.MetaRight = { hand: "right", xPct: -124, yPct: 12, rotDeg: -1 };
  map.ContextMenu = { hand: "right", xPct: -110, yPct: 12, rotDeg: 0 };
  map.ControlRight = { hand: "right", xPct: -96, yPct: 12, rotDeg: 1 };

  // Navigation cluster & arrow keys (right hand)
  map.Insert = { hand: "right", xPct: -80, yPct: -19, rotDeg: 0.5 };
  map.Home = { hand: "right", xPct: -68, yPct: -19, rotDeg: 1 };
  map.PageUp = { hand: "right", xPct: -56, yPct: -19, rotDeg: 1.5 };
  map.Delete = { hand: "right", xPct: -80, yPct: -13, rotDeg: 0.5 };
  map.End = { hand: "right", xPct: -68, yPct: -13, rotDeg: 1 };
  map.PageDown = { hand: "right", xPct: -56, yPct: -13, rotDeg: 1.5 };
  map.ArrowUp = { hand: "right", xPct: -66, yPct: 6, rotDeg: 1 };
  map.ArrowLeft = { hand: "right", xPct: -78, yPct: 13, rotDeg: 0.5 };
  map.ArrowDown = { hand: "right", xPct: -66, yPct: 13, rotDeg: 1 };
  map.ArrowRight = { hand: "right", xPct: -54, yPct: 13, rotDeg: 2 };

  return map;
})();

function getKeyAssignment(code: string, key: string): KeyAssignment {
  const direct = KEY_POSE_MAP[code];
  if (direct) return direct;

  if (code.startsWith("Numpad")) {
    let hash = 0;
    for (let i = 0; i < code.length; i++) {
      hash = (hash * 31 + code.charCodeAt(i)) | 0;
    }
    const u = (Math.abs(hash) % 100) / 100;
    const v = (Math.abs(hash >> 7) % 100) / 100;
    return {
      hand: "right",
      xPct: -76 + u * 36,
      yPct: -16 + v * 26,
      rotDeg: 0.5 + u * 1.5,
    };
  }

  // Deterministic fallback hash for unmapped keys
  const label = code || key || "Key";
  let hash = 0;
  for (let i = 0; i < label.length; i++) {
    hash = (hash * 31 + label.charCodeAt(i)) | 0;
  }
  const u = (Math.abs(hash) % 100) / 100;
  const v = (Math.abs(hash >> 7) % 100) / 100;
  if (u >= 0.5) {
    const rt = (u - 0.5) * 2;
    return {
      hand: "right",
      xPct: -178 + rt * 84,
      yPct: -18 + v * 28,
      rotDeg: -5 + rt * 7,
    };
  }
  const lt = u * 2;
  return {
    hand: "left",
    xPct: -8 + lt * 64,
    yPct: -18 + v * 28,
    rotDeg: -4 + lt * 7,
  };
}

export default function DeskKeyboard({
  isZoomedOut,
  onRightHandKey,
}: {
  isZoomedOut: boolean;
  onRightHandKey?: (pose: KeyboardHandPose) => void;
}) {
  const { isActive: isDestructionActive, stages, hitCounts, hitObject } =
    useDestruction();
  const stage = stages.keyboard;
  const cutout = useCutoutSrc(
    stage > 0 ? KEYBOARD_SRCS[stage] : null,
    KEYBOARD_CUTOUT_OPTS
  );
  const keyboardSrc = stage > 0 ? cutout ?? KEYBOARD_SRCS[0] : KEYBOARD_SRCS[0];
  const canSmash = isDestructionActive && isZoomedOut;

  const leftHandRef = useRef<HTMLImageElement>(null);
  const onRightHandKeyRef = useRef(onRightHandKey);
  const currentRef = useRef({ x: 0, y: 0, rot: 0, dip: 0 });
  const targetRef = useRef({ x: 0, y: 0, rot: 0, dip: 0 });
  const returningRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const dipTimerRef = useRef<number | null>(null);
  const idleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    onRightHandKeyRef.current = onRightHandKey;
  }, [onRightHandKey]);

  useEffect(() => {
    const clearTimers = () => {
      if (dipTimerRef.current !== null) {
        window.clearTimeout(dipTimerRef.current);
        dipTimerRef.current = null;
      }
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
    };

    const stopRaf = () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };

    const resetHand = () => {
      clearTimers();
      stopRaf();
      currentRef.current = { x: 0, y: 0, rot: 0, dip: 0 };
      targetRef.current = { x: 0, y: 0, rot: 0, dip: 0 };
      returningRef.current = false;
      if (leftHandRef.current) {
        leftHandRef.current.style.transform = "";
      }
    };

    if (!isZoomedOut || isDestructionActive) {
      resetHand();
      return;
    }

    const applyTransform = () => {
      const el = leftHandRef.current;
      if (!el) return;
      const cur = currentRef.current;
      const yWithDip = cur.y + cur.dip * 6;
      const scale = 1 - cur.dip * 0.025;
      el.style.transform = `translate3d(${cur.x.toFixed(2)}px, ${yWithDip.toFixed(2)}px, 0) rotate(${cur.rot.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
    };

    const ensureRaf = () => {
      if (rafRef.current !== null) return;

      const step = () => {
        const cur = currentRef.current;
        const target = targetRef.current;
        const lerp = returningRef.current ? 0.2 : 0.36;

        const dx = target.x - cur.x;
        const dy = target.y - cur.y;
        const drot = target.rot - cur.rot;
        const ddip = target.dip - cur.dip;

        if (
          Math.abs(dx) < 0.15 &&
          Math.abs(dy) < 0.15 &&
          Math.abs(drot) < 0.05 &&
          Math.abs(ddip) < 0.01
        ) {
          cur.x = target.x;
          cur.y = target.y;
          cur.rot = target.rot;
          cur.dip = target.dip;
          applyTransform();
          rafRef.current = null;
          return;
        }

        cur.x += dx * lerp;
        cur.y += dy * lerp;
        cur.rot += drot * lerp;
        cur.dip += ddip * 0.45;
        applyTransform();
        rafRef.current = window.requestAnimationFrame(step);
      };

      rafRef.current = window.requestAnimationFrame(step);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const assignment = getKeyAssignment(e.code, e.key);
      if (assignment.hand === "right") {
        onRightHandKeyRef.current?.({
          xPct: assignment.xPct,
          yPct: assignment.yPct,
          rotDeg: assignment.rotDeg,
        });
        return;
      }

      const el = leftHandRef.current;
      if (!el) return;
      const handWidth = el.offsetWidth;
      const handHeight = el.offsetHeight;
      if (handWidth <= 0 || handHeight <= 0) return;

      const jitterX = (Math.random() - 0.5) * 5;
      const jitterY = (Math.random() - 0.5) * 3;
      const jitterRot = (Math.random() - 0.5) * 2;

      returningRef.current = false;
      targetRef.current = {
        x: ((assignment.xPct + jitterX) / 100) * handWidth,
        y: ((assignment.yPct + jitterY) / 100) * handHeight,
        rot: assignment.rotDeg + jitterRot,
        dip: 1,
      };
      ensureRaf();

      if (dipTimerRef.current !== null) {
        window.clearTimeout(dipTimerRef.current);
      }
      dipTimerRef.current = window.setTimeout(() => {
        dipTimerRef.current = null;
        targetRef.current.dip = 0;
        ensureRaf();
      }, 85);

      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
      }
      idleTimerRef.current = window.setTimeout(() => {
        idleTimerRef.current = null;
        returningRef.current = true;
        targetRef.current = { x: 0, y: 0, rot: 0, dip: 0 };
        ensureRaf();
      }, 650);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      resetHand();
    };
  }, [isZoomedOut, isDestructionActive]);

  return (
    <>
      <div className="absolute top-[calc(50%+min(18vw,23.5vh))] left-[42%] -translate-x-1/2 rotate-1 w-[70%] pointer-events-none select-none">
        <div
          key={hitCounts.keyboard}
          className={
            canSmash && hitCounts.keyboard > 0 ? "destruction-buckle" : ""
          }
        >
          <img
            src={keyboardSrc}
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
              hitObject("keyboard", e.clientX, e.clientY);
            }}
            aria-label="Smash keyboard"
            className="absolute inset-0 z-10 bg-transparent border-0 p-0 pointer-events-auto cursor-pointer focus:outline-none"
          />
        )}
      </div>
      {!isDestructionActive && (
        <img
          ref={leftHandRef}
          src="/media/desk/lefthand.png"
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          className="absolute top-[calc(53%+min(22vw,28.5vh))] left-[4%] w-[25%] h-auto object-contain will-change-transform"
        />
      )}
    </>
  );
}
