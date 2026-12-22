"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
    return () => {
      window.removeEventListener("resize", handleResize);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [applyWorldToDom, wakePhysicsLoop]);

  // Wake physics loop when entering under-desk view; pause when leaving
  useEffect(() => {
    if (!isActive) {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      const world = worldRef.current;
      if (world?.grab) {
        releaseGrab(world);
        setIsDragging(false);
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
  }, [isActive, applyWorldToDom, wakePhysicsLoop]);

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
        <img
          src="/media/desk/garbagebin.png"
          alt=""
          draggable={false}
          decoding="async"
          className="w-full h-full object-contain pointer-events-none select-none"
        />
      </div>

      {/* Bin main body hit target (grabs can when not clicking a ball or bottom strip) */}
      <div
        ref={binBodyHitRef}
        className="absolute top-0 left-0 z-[15] will-change-transform pointer-events-none"
      >
        <div
          role="presentation"
          onPointerDown={handleBinPointerDown}
          className="absolute top-[10%] left-[9%] w-[82%] h-[82%] pointer-events-auto cursor-grab active:cursor-grabbing touch-none"
        />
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
          onPointerDown={handleBallPointerDown(index)}
          decoding="async"
          className="absolute top-0 left-0 z-20 object-contain will-change-transform pointer-events-auto cursor-grab active:cursor-grabbing touch-none select-none"
        />
      ))}

      {/* Bin solid bottom grab handle (always lifts & pivots can from bottom) */}
      <div
        ref={binBottomHitRef}
        className="absolute top-0 left-0 z-[35] will-change-transform pointer-events-none"
      >
        <div
          role="presentation"
          onPointerDown={handleBinPointerDown}
          aria-label="Grab bottom of garbage bin"
          className="absolute top-[82%] left-[14%] w-[72%] h-[16%] pointer-events-auto cursor-grab active:cursor-grabbing touch-none"
        />
      </div>
    </div>
  );
}
