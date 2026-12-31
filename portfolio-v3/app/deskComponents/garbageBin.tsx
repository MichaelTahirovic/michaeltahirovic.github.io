"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useCutoutSrc } from "./cutoutImage";
import { triggerMichaelAiEvent } from "@/app/_computerScreen/utils/michaelAiStore";
import { useDestruction } from "./destructionMode";
import {
  createUnderDeskWorld,
  releaseGrab,
  resizeWorld,
  startBallGrab,
  startBinGrab,
  stepUnderDeskWorld,
  updateGrabPointer,
  type UnderDeskWorld,
} from "./underDeskPhysics";

const BIN_CUTOUT_OPTS = { mode: "all-white" as const };
const BIN_SRCS: Record<0 | 1 | 2, string> = {
  0: "/media/desk/garbagebin.png",
  1: "/media/desk/Stage%201/stage1garbagecan.jpeg",
  2: "/media/desk/Stage%202/stage2garbagecan.jpeg",
};

const PAPER_BALL_SRCS = [
  "/media/desk/paperball1.png",
  "/media/desk/paperball2.png",
  "/media/desk/paperball3.png",
] as const;

function isWorldSettled(world: UnderDeskWorld): boolean {
  if (world.grab !== null) return false;
  const { bin, balls } = world;
  if (Math.hypot(bin.vx, bin.vy) >= 2 || Math.abs(bin.omega) >= 0.02) {
    return false;
  }
  for (let i = 0; i < balls.length; i++) {
    const b = balls[i];
    if (Math.hypot(b.vx, b.vy) >= 2 || Math.abs(b.omega) >= 0.02) {
      return false;
    }
  }
  return true;
}

export default function GarbageBin({ isActive }: { isActive: boolean }) {
  const {
    isActive: isDestructionActive,
    isZoomedOut,
    stages,
    hitCounts,
    hitObject,
  } = useDestruction();

  const binStage = stages.garbagecan;
  const binCutout = useCutoutSrc(
    binStage > 0 ? BIN_SRCS[binStage] : null,
    BIN_CUTOUT_OPTS
  );
  const binSrc = binStage > 0 ? binCutout ?? BIN_SRCS[0] : BIN_SRCS[0];
  const canSmash = isDestructionActive && isZoomedOut;

  const containerRef = useRef<HTMLDivElement>(null);
  const binBackRef = useRef<HTMLDivElement>(null);
  const binBodyHitRef = useRef<HTMLDivElement>(null);
  const binBottomHitRef = useRef<HTMLDivElement>(null);
  const ballRefs = useRef<(HTMLImageElement | null)[]>([]);
  const worldRef = useRef<UnderDeskWorld | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const settledFramesRef = useRef<number>(0);
  const isActiveRef = useRef<boolean>(isActive);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    isActiveRef.current = isActive;
  }, [isActive]);

  useEffect(() => {
    if (!isDragging) return;
    const prevCursor = document.body.style.cursor;
    document.body.style.cursor = "grabbing";
    return () => {
      document.body.style.cursor = prevCursor;
    };
  }, [isDragging]);

  const applyWorldToDom = useCallback((world: UnderDeskWorld) => {
    const { bin, balls } = world;
    const binX = bin.x - bin.width * bin.comFracX;
    const binY = bin.y - bin.height * bin.comFracY;
    const binTransform = `translate3d(${binX.toFixed(2)}px, ${binY.toFixed(2)}px, 0) rotate(${bin.angle.toFixed(4)}rad)`;
    const binW = `${bin.width.toFixed(2)}px`;
    const binH = `${bin.height.toFixed(2)}px`;
    const binOrigin = `${bin.comFracX * 100}% ${bin.comFracY * 100}%`;

    const binLayers = [
      binBackRef.current,
      binBodyHitRef.current,
      binBottomHitRef.current,
    ];
    for (let i = 0; i < binLayers.length; i++) {
      const el = binLayers[i];
      if (!el) continue;
      el.style.width = binW;
      el.style.height = binH;
      el.style.transformOrigin = binOrigin;
      el.style.transform = binTransform;
    }

    for (let i = 0; i < balls.length; i++) {
      const ball = balls[i];
      const el = ballRefs.current[i];
      if (!el) continue;
      el.style.width = `${ball.renderW.toFixed(2)}px`;
      el.style.height = `${ball.renderH.toFixed(2)}px`;
      el.style.transform = `translate3d(${(ball.x - ball.renderW / 2).toFixed(2)}px, ${(ball.y - ball.renderH / 2).toFixed(2)}px, 0) rotate(${ball.angle.toFixed(4)}rad)`;
    }
  }, []);

  const wakePhysicsLoop = useCallback(() => {
    if (!isActiveRef.current || !worldRef.current) return;
    settledFramesRef.current = 0;
    if (rafRef.current !== null) return;

    lastTimeRef.current = performance.now();
    const tick = (now: number) => {
      const activeWorld = worldRef.current;
      if (!activeWorld || !isActiveRef.current) {
        rafRef.current = null;
        return;
      }

      const dt = Math.min(0.033, Math.max(0.001, (now - lastTimeRef.current) / 1000));
      lastTimeRef.current = now;

      stepUnderDeskWorld(activeWorld, dt);
      applyWorldToDom(activeWorld);

      if (isWorldSettled(activeWorld)) {
        settledFramesRef.current += 1;
        if (settledFramesRef.current >= 20) {
          rafRef.current = null;
          return;
        }
      } else {
        settledFramesRef.current = 0;
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, [applyWorldToDom]);

  // Initialize world and listen for container resizes
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.offsetWidth || window.innerWidth;
    const height = container.offsetHeight || window.innerHeight;
    const world = createUnderDeskWorld(width, height);
    worldRef.current = world;
    applyWorldToDom(world);

    const handleResize = () => {
      const activeWorld = worldRef.current;
      const el = containerRef.current;
      if (!activeWorld || !el) return;
      resizeWorld(
        activeWorld,
        el.offsetWidth || window.innerWidth,
        el.offsetHeight || window.innerHeight
      );
      applyWorldToDom(activeWorld);
      wakePhysicsLoop();
    };

    window.addEventListener("resize", handleResize);
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    return () => {
      window.removeEventListener("resize", handleResize);
      resizeObserver.disconnect();
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [applyWorldToDom, wakePhysicsLoop]);

  // Wake physics loop when entering under-desk view; pause when leaving or in destruction mode
  useEffect(() => {
    if (isDestructionActive) {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      const el = containerRef.current;
      let world = worldRef.current;
      if (!world && el) {
        world = createUnderDeskWorld(
          el.offsetWidth || window.innerWidth,
          el.offsetHeight || window.innerHeight
        );
        worldRef.current = world;
      } else if (world && el) {
        resizeWorld(
          world,
          el.offsetWidth || window.innerWidth,
          el.offsetHeight || window.innerHeight
        );
      }
      if (world) {
        if (world.grab) {
          releaseGrab(world);
          window.requestAnimationFrame(() => setIsDragging(false));
        }
        applyWorldToDom(world);
      }
      return;
    }

    if (!isActive) {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      const world = worldRef.current;
      if (world?.grab) {
        releaseGrab(world);
        window.requestAnimationFrame(() => setIsDragging(false));
      }
      return;
    }

    const world = worldRef.current;
    if (world) {
      applyWorldToDom(world);
      wakePhysicsLoop();
    }

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isActive, isDestructionActive, applyWorldToDom, wakePhysicsLoop]);

  const toWorldPoint = (clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: clientX, y: clientY };
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const attachWindowDragListeners = () => {
    setIsDragging(true);

    const handleMove = (ev: PointerEvent) => {
      const world = worldRef.current;
      if (!world) return;
      const pt = toWorldPoint(ev.clientX, ev.clientY);
      updateGrabPointer(world, pt.x, pt.y);
    };

    const handleEnd = () => {
      const world = worldRef.current;
      if (world) {
        releaseGrab(world);
        triggerMichaelAiEvent("garbage-throw");
      }
      setIsDragging(false);
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleEnd);
      window.removeEventListener("pointercancel", handleEnd);
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleEnd);
    window.addEventListener("pointercancel", handleEnd);
  };

  const handleBinPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const world = worldRef.current;
    if (!world) return;
    e.preventDefault();
    e.stopPropagation();
    const pt = toWorldPoint(e.clientX, e.clientY);
    startBinGrab(world, pt.x, pt.y);
    wakePhysicsLoop();
    attachWindowDragListeners();
  };

  const handleBallPointerDown =
    (index: number) => (e: React.PointerEvent<HTMLImageElement>) => {
      const world = worldRef.current;
      if (!world) return;
      e.preventDefault();
      e.stopPropagation();
      const pt = toWorldPoint(e.clientX, e.clientY);
      startBallGrab(world, index, pt.x, pt.y);
      wakePhysicsLoop();
      attachWindowDragListeners();
    };

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 z-[15] pointer-events-none select-none overflow-hidden"
    >
      {/* Garbage bin layer (sits behind paper balls) */}
      <div
        ref={binBackRef}
        aria-hidden="true"
        className="absolute top-0 left-0 z-10 will-change-transform pointer-events-none"
      >
        <div
          key={hitCounts.garbagecan}
          className={`w-full h-full ${
            canSmash && hitCounts.garbagecan > 0 ? "destruction-buckle" : ""
          }`}
        >
          <img
            src={binSrc}
            alt=""
            draggable={false}
            decoding="async"
            className={`w-full h-full object-contain pointer-events-none select-none ${
              binStage === 2 ? "translate-y-[12%]" : ""
            }`}
          />
        </div>
      </div>

      {/* Bin main body hit target (grabs can normally, smashes in destruction mode) */}
      <div
        ref={binBodyHitRef}
        className="absolute top-0 left-0 z-[15] will-change-transform pointer-events-none"
      >
        {canSmash ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              hitObject("garbagecan", e.clientX, e.clientY);
            }}
            aria-label="Smash garbage can"
            className="absolute top-[6%] left-[6%] w-[88%] h-[90%] z-30 bg-transparent border-0 p-0 pointer-events-auto cursor-pointer focus:outline-none"
          />
        ) : (
          <div
            role="presentation"
            onPointerDown={handleBinPointerDown}
            className="absolute top-[10%] left-[9%] w-[82%] h-[82%] pointer-events-auto cursor-grab active:cursor-grabbing touch-none"
          />
        )}
      </div>

      {/* 3 interactive paper balls (2 inside bin, 1 on floor by default) */}
      {PAPER_BALL_SRCS.map((src, index) => (
        <img
          key={src}
          ref={(el) => {
            ballRefs.current[index] = el;
          }}
          src={src}
          alt={`Crumpled paper ball ${index + 1}`}
          draggable={false}
          onPointerDown={isDestructionActive ? undefined : handleBallPointerDown(index)}
          decoding="async"
          className={`absolute top-0 left-0 z-20 object-contain will-change-transform select-none ${
            isDestructionActive
              ? "pointer-events-none"
              : "pointer-events-auto cursor-grab active:cursor-grabbing touch-none"
          }`}
        />
      ))}

      {/* Bin solid bottom grab handle (always lifts & pivots can from bottom) */}
      <div
        ref={binBottomHitRef}
        className="absolute top-0 left-0 z-[35] will-change-transform pointer-events-none"
      >
        {!isDestructionActive && (
          <div
            role="presentation"
            onPointerDown={handleBinPointerDown}
            aria-label="Grab bottom of garbage bin"
            className="absolute top-[82%] left-[14%] w-[72%] h-[16%] pointer-events-auto cursor-grab active:cursor-grabbing touch-none"
          />
        )}
      </div>
    </div>
  );
}
