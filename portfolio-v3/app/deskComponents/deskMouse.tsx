"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

const DEFAULT_MOUSE_CABLE_D = "M 92 40.3 C -65 25, -140 -255, -560 -355";

export interface DeskMouseHandle {
  moveTo: (offsetX: number, offsetY: number) => void;
}

const DeskMouse = forwardRef<DeskMouseHandle, { isZoomedOut: boolean }>(
  function DeskMouse({ isZoomedOut }, ref) {
    const isZoomedOutRef = useRef(isZoomedOut);
    const mouseAnchorRef = useRef<HTMLDivElement>(null);
    const mouseImgRef = useRef<HTMLImageElement>(null);
    const rightHandRef = useRef<HTMLImageElement>(null);
    const cableBorderPathRef = useRef<SVGPathElement>(null);
    const cableOuterPathRef = useRef<SVGPathElement>(null);
    const cableInnerPathRef = useRef<SVGPathElement>(null);
    const deskMouseCurrentRef = useRef({ x: 0, y: 0 });
    const deskMouseTargetRef = useRef({ x: 0, y: 0 });
    const deskMouseRafRef = useRef<number | null>(null);

    useEffect(() => {
      isZoomedOutRef.current = isZoomedOut;
    }, [isZoomedOut]);

    useEffect(() => {
      return () => {
        if (deskMouseRafRef.current !== null) {
          window.cancelAnimationFrame(deskMouseRafRef.current);
          deskMouseRafRef.current = null;
        }
      };
    }, []);

    const applyDeskMouseOffset = (tx: number, ty: number) => {
      const rad = Math.PI / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const localTx = tx * cos - ty * sin;
      const localTy = tx * sin + ty * cos;

      if (mouseImgRef.current) {
        mouseImgRef.current.style.transform = `translate3d(${localTx.toFixed(2)}px, ${localTy.toFixed(2)}px, 0)`;
      }
      if (rightHandRef.current) {
        rightHandRef.current.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
      }

      const anchorWidth = mouseAnchorRef.current?.offsetWidth ?? 0;
      const unitsPerPx = anchorWidth > 0 ? 572 / anchorWidth : 0;
      const dxSvg = localTx * unitsPerPx;
      const dySvg = localTy * unitsPerPx;
      const d = `M ${(92 + dxSvg).toFixed(1)} ${(40.3 + dySvg).toFixed(1)} C ${(-65 + dxSvg).toFixed(1)} ${(25 + dySvg).toFixed(1)}, ${(-140 + dxSvg * 0.25).toFixed(1)} ${(-255 + dySvg * 0.25).toFixed(1)}, -560 -355`;

      cableBorderPathRef.current?.setAttribute("d", d);
      cableOuterPathRef.current?.setAttribute("d", d);
      cableInnerPathRef.current?.setAttribute("d", d);
    };

    const moveTo = (offsetX: number, offsetY: number) => {
      if (!isZoomedOutRef.current) return;
      deskMouseTargetRef.current = { x: offsetX, y: offsetY };

      if (deskMouseRafRef.current !== null) return;

      const step = () => {
        const cur = deskMouseCurrentRef.current;
        const target = deskMouseTargetRef.current;
        const dx = target.x - cur.x;
        const dy = target.y - cur.y;

        if (Math.hypot(dx, dy) < 0.1) {
          cur.x = target.x;
          cur.y = target.y;
          applyDeskMouseOffset(cur.x, cur.y);
          deskMouseRafRef.current = null;
          return;
        }

        cur.x += dx * 0.30;
        cur.y += dy * 0.30;
        applyDeskMouseOffset(cur.x, cur.y);
        deskMouseRafRef.current = window.requestAnimationFrame(step);
      };

      deskMouseRafRef.current = window.requestAnimationFrame(step);
    };

    useImperativeHandle(ref, () => ({ moveTo }));

    useEffect(() => {
      if (!isZoomedOut) {
        if (deskMouseRafRef.current !== null) {
          window.cancelAnimationFrame(deskMouseRafRef.current);
          deskMouseRafRef.current = null;
        }
        deskMouseCurrentRef.current = { x: 0, y: 0 };
        deskMouseTargetRef.current = { x: 0, y: 0 };
        applyDeskMouseOffset(0, 0);
      }
    }, [isZoomedOut]);

    return (
      <>
        <div
          ref={mouseAnchorRef}
          className="absolute top-[calc(50%+min(18.5vw,24vh))] left-[80%] -rotate-1 w-[13.75%] aspect-[572/786]"
        >
          <svg
            viewBox="0 0 572 786"
            aria-hidden="true"
            className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
          >
            <defs>
              <filter
                id="mouse-cable-shadow"
                filterUnits="userSpaceOnUse"
                x="-900"
                y="-700"
                width="1900"
                height="1400"
              >
                <feDropShadow
                  dx="0"
                  dy="24"
                  stdDeviation="12"
                  floodColor="rgba(0,0,0,0.45)"
                />
              </filter>
            </defs>
            <g filter="url(#mouse-cable-shadow)">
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
            </g>
          </svg>
          <img
            ref={mouseImgRef}
            src="/media/desk/mouse.png"
            alt=""
            aria-hidden="true"
            draggable={false}
            className="relative block w-full h-full object-contain will-change-transform drop-shadow-[0_8px_8px_rgba(0,0,0,0.45)]"
          />
        </div>
        <img
          ref={rightHandRef}
          src="/media/desk/righthand.png"
          alt=""
          aria-hidden="true"
          draggable={false}
          className="absolute top-[calc(50%+min(23vw,30vh))] left-[78%] w-[25%] h-auto object-contain will-change-transform drop-shadow-[0_12px_12px_rgba(0,0,0,0.45)]"
        />
      </>
    );
  }
);

DeskMouse.displayName = "DeskMouse";

export default DeskMouse;
