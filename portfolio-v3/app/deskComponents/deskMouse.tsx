"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { useCutoutSrc } from "./cutoutImage";
import { useDestruction } from "./destructionMode";

const DEFAULT_MOUSE_CABLE_D = "M 92 40.3 C -65 25, -140 -255, -560 -355";
const MOUSE_CUTOUT_OPTS = { mode: "border" as const };
const MOUSE_SRCS: Record<0 | 1 | 2, string> = {
  0: "/media/desk/mouse.png",
  1: "/media/desk/Stage%201/stage1mouse.jpeg",
  2: "/media/desk/Stage%202/stage2mouse.jpeg",
};

export interface RightHandKeyPose {
  xPct: number;
  yPct: number;
  rotDeg: number;
}

export interface DeskMouseHandle {
  moveTo: (offsetX: number, offsetY: number) => void;
  pressRightKey: (pose: RightHandKeyPose) => void;
}

const DeskMouse = forwardRef<DeskMouseHandle, { isZoomedOut: boolean }>(
  function DeskMouse({ isZoomedOut }, ref) {
    const { isActive: isDestructionActive, stages, hitCounts, hitObject } =
      useDestruction();
    const isDestructionActiveRef = useRef(isDestructionActive);
    const stage = stages.mouse;
    const cutout = useCutoutSrc(
      stage > 0 ? MOUSE_SRCS[stage] : null,
      MOUSE_CUTOUT_OPTS
    );
    const mouseSrc = stage > 0 ? cutout ?? MOUSE_SRCS[0] : MOUSE_SRCS[0];
    const canSmash = isDestructionActive && isZoomedOut;

    const isZoomedOutRef = useRef(isZoomedOut);
    const mouseAnchorRef = useRef<HTMLDivElement>(null);
    const mouseImgRef = useRef<HTMLImageElement>(null);
    const rightHandRef = useRef<HTMLImageElement>(null);
    const cableShadowPathRef = useRef<SVGPathElement>(null);
    const cableBorderPathRef = useRef<SVGPathElement>(null);
    const cableOuterPathRef = useRef<SVGPathElement>(null);
    const cableInnerPathRef = useRef<SVGPathElement>(null);

    const deskMouseCurrentRef = useRef({ x: 0, y: 0 });
    const deskMouseTargetRef = useRef({ x: 0, y: 0 });
    const rightHandCurrentRef = useRef({ x: 0, y: 0, rot: 0, dip: 0 });
    const rightHandTargetRef = useRef({ x: 0, y: 0, rot: 0, dip: 0 });
    const handModeRef = useRef<"mouse" | "keyboard">("mouse");

    const deskMouseRafRef = useRef<number | null>(null);
    const dipTimerRef = useRef<number | null>(null);
    const idleTimerRef = useRef<number | null>(null);

    const clearHandTimers = () => {
      if (dipTimerRef.current !== null) {
        window.clearTimeout(dipTimerRef.current);
        dipTimerRef.current = null;
      }
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
    };

    const applyDeskMouseOffset = (tx: number, ty: number) => {
      const rad = Math.PI / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const localTx = tx * cos - ty * sin;
      const localTy = tx * sin + ty * cos;

      if (mouseImgRef.current) {
        mouseImgRef.current.style.transform = `translate3d(${localTx.toFixed(2)}px, ${localTy.toFixed(2)}px, 0)`;
      }

      const anchorWidth = mouseAnchorRef.current?.offsetWidth ?? 0;
      const unitsPerPx = anchorWidth > 0 ? 572 / anchorWidth : 0;
      const dxSvg = localTx * unitsPerPx;
      const dySvg = localTy * unitsPerPx;
      const d = `M ${(92 + dxSvg).toFixed(1)} ${(40.3 + dySvg).toFixed(1)} C ${(-65 + dxSvg).toFixed(1)} ${(25 + dySvg).toFixed(1)}, ${(-140 + dxSvg * 0.25).toFixed(1)} ${(-255 + dySvg * 0.25).toFixed(1)}, -560 -355`;

      cableShadowPathRef.current?.setAttribute("d", d);
      cableBorderPathRef.current?.setAttribute("d", d);
      cableOuterPathRef.current?.setAttribute("d", d);
      cableInnerPathRef.current?.setAttribute("d", d);
    };

    const applyRightHandTransform = () => {
      const el = rightHandRef.current;
      if (!el) return;
      const cur = rightHandCurrentRef.current;
      const yWithDip = cur.y + cur.dip * 6;
      const scale = 1 - cur.dip * 0.025;
      el.style.transform = `translate3d(${cur.x.toFixed(2)}px, ${yWithDip.toFixed(2)}px, 0) rotate(${cur.rot.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
    };

    const ensureRaf = () => {
      if (deskMouseRafRef.current !== null) return;

      const step = () => {
        const mCur = deskMouseCurrentRef.current;
        const mTarget = deskMouseTargetRef.current;
        const mDx = mTarget.x - mCur.x;
        const mDy = mTarget.y - mCur.y;

        const hCur = rightHandCurrentRef.current;
        const hTarget = rightHandTargetRef.current;
        const hDx = hTarget.x - hCur.x;
        const hDy = hTarget.y - hCur.y;
        const hDrot = hTarget.rot - hCur.rot;
        const hDdip = hTarget.dip - hCur.dip;

        const mouseDone = Math.hypot(mDx, mDy) < 0.1;
        const handDone =
          Math.abs(hDx) < 0.15 &&
          Math.abs(hDy) < 0.15 &&
          Math.abs(hDrot) < 0.05 &&
          Math.abs(hDdip) < 0.01;

        if (mouseDone) {
          mCur.x = mTarget.x;
          mCur.y = mTarget.y;
        } else {
          mCur.x += mDx * 0.30;
          mCur.y += mDy * 0.30;
        }
        applyDeskMouseOffset(mCur.x, mCur.y);

        if (handDone) {
          hCur.x = hTarget.x;
          hCur.y = hTarget.y;
          hCur.rot = hTarget.rot;
          hCur.dip = hTarget.dip;
        } else {
          const handLerp = handModeRef.current === "keyboard" ? 0.36 : 0.28;
          hCur.x += hDx * handLerp;
          hCur.y += hDy * handLerp;
          hCur.rot += hDrot * handLerp;
          hCur.dip += hDdip * 0.45;
        }
        applyRightHandTransform();

        if (mouseDone && handDone) {
          deskMouseRafRef.current = null;
          return;
        }

        deskMouseRafRef.current = window.requestAnimationFrame(step);
      };

      deskMouseRafRef.current = window.requestAnimationFrame(step);
    };

    useEffect(() => {
      isZoomedOutRef.current = isZoomedOut;
    }, [isZoomedOut]);

    useEffect(() => {
      isDestructionActiveRef.current = isDestructionActive;
    }, [isDestructionActive]);

    useEffect(() => {
      return () => {
        clearHandTimers();
        if (deskMouseRafRef.current !== null) {
          window.cancelAnimationFrame(deskMouseRafRef.current);
          deskMouseRafRef.current = null;
        }
      };
    }, []);

    const moveTo = (offsetX: number, offsetY: number) => {
      if (!isZoomedOutRef.current || isDestructionActiveRef.current) return;
      clearHandTimers();
      handModeRef.current = "mouse";
      deskMouseTargetRef.current = { x: offsetX, y: offsetY };
      rightHandTargetRef.current = { x: offsetX, y: offsetY, rot: 0, dip: 0 };
      ensureRaf();
    };

    const pressRightKey = (pose: RightHandKeyPose) => {
      if (!isZoomedOutRef.current || isDestructionActiveRef.current) return;
      const el = rightHandRef.current;
      if (!el) return;
      const handWidth = el.offsetWidth;
      const handHeight = el.offsetHeight;
      if (handWidth <= 0 || handHeight <= 0) return;

      const jitterX = (Math.random() - 0.5) * 5;
      const jitterY = (Math.random() - 0.5) * 3;
      const jitterRot = (Math.random() - 0.5) * 2;

      handModeRef.current = "keyboard";
      rightHandTargetRef.current = {
        x: ((pose.xPct + jitterX) / 100) * handWidth,
        y: ((pose.yPct + jitterY) / 100) * handHeight,
        rot: pose.rotDeg + jitterRot,
        dip: 1,
      };
      ensureRaf();

      if (dipTimerRef.current !== null) {
        window.clearTimeout(dipTimerRef.current);
      }
      dipTimerRef.current = window.setTimeout(() => {
        dipTimerRef.current = null;
        rightHandTargetRef.current.dip = 0;
        ensureRaf();
      }, 85);

      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
      }
      idleTimerRef.current = window.setTimeout(() => {
        idleTimerRef.current = null;
        handModeRef.current = "mouse";
        rightHandTargetRef.current = {
          x: deskMouseTargetRef.current.x,
          y: deskMouseTargetRef.current.y,
          rot: 0,
          dip: 0,
        };
        ensureRaf();
      }, 650);
    };

    useImperativeHandle(ref, () => ({ moveTo, pressRightKey }));

    useEffect(() => {
      if (!isZoomedOut || isDestructionActive) {
        clearHandTimers();
        if (deskMouseRafRef.current !== null) {
          window.cancelAnimationFrame(deskMouseRafRef.current);
          deskMouseRafRef.current = null;
        }
        handModeRef.current = "mouse";
        deskMouseCurrentRef.current = { x: 0, y: 0 };
        deskMouseTargetRef.current = { x: 0, y: 0 };
        rightHandCurrentRef.current = { x: 0, y: 0, rot: 0, dip: 0 };
        rightHandTargetRef.current = { x: 0, y: 0, rot: 0, dip: 0 };
        applyDeskMouseOffset(0, 0);
        if (rightHandRef.current) {
          rightHandRef.current.style.transform = "";
        }
      }
    }, [isZoomedOut, isDestructionActive]);

    return (
      <>
        <div
          ref={mouseAnchorRef}
          className="absolute top-[calc(50%+min(18.5vw,24vh))] left-[80%] -rotate-1 w-[13.75%] aspect-[572/786]"
        >
          {stage < 2 && (
            <svg
              viewBox="0 0 572 786"
              aria-hidden="true"
              className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
            >
              {/* Lightweight offset stroke shadow instead of SVG feDropShadow filter */}
              <path
                ref={cableShadowPathRef}
                d={DEFAULT_MOUSE_CABLE_D}
                transform="translate(0, 14)"
                fill="none"
                stroke="rgba(0,0,0,0.28)"
                strokeWidth={10}
                strokeLinecap="round"
              />
              <path
                ref={cableBorderPathRef}
                d={DEFAULT_MOUSE_CABLE_D}
                fill="none"
                stroke="#d6d6d693"
                strokeWidth={13.5}
                strokeLinecap="butt"
              />
              <path
                ref={cableOuterPathRef}
                d={DEFAULT_MOUSE_CABLE_D}
                fill="none"
                stroke="#1e1e21"
                strokeWidth={8.5}
                strokeLinecap="round"
              />
              <path
                ref={cableInnerPathRef}
                d={DEFAULT_MOUSE_CABLE_D}
                fill="none"
                stroke="#08080a"
                strokeWidth={4.8}
                strokeLinecap="round"
              />
            </svg>
          )}
          <div
            key={hitCounts.mouse}
            className={`relative w-full h-full ${
              canSmash && hitCounts.mouse > 0 ? "destruction-buckle" : ""
            }`}
          >
            <img
              ref={mouseImgRef}
              src={mouseSrc}
              alt=""
              aria-hidden="true"
              draggable={false}
              decoding="async"
              className="relative block w-full h-full object-contain will-change-transform"
            />
          </div>
          {canSmash && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                hitObject("mouse", e.clientX, e.clientY);
              }}
              aria-label="Smash mouse"
              className="absolute inset-0 z-10 bg-transparent border-0 p-0 pointer-events-auto cursor-pointer focus:outline-none"
            />
          )}
        </div>
        {!isDestructionActive && (
          <img
            ref={rightHandRef}
            src="/media/desk/righthand.png"
            alt=""
            aria-hidden="true"
            draggable={false}
            decoding="async"
            className="absolute top-[calc(50%+min(23vw,30vh))] left-[78%] w-[25%] h-auto object-contain will-change-transform"
          />
        )}
      </>
    );
  }
);

DeskMouse.displayName = "DeskMouse";

export default DeskMouse;
