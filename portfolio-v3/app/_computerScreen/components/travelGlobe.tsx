"use client";

import {
  geoDistance,
  geoGraticule10,
  geoOrthographic,
  geoPath,
  type GeoSphere,
} from "d3-geo";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type TouchEvent as ReactTouchEvent,
} from "react";
import { feature, mesh } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import countriesAtlasRaw from "world-atlas/countries-110m.json";
import type { TravelLocation } from "@/app/_computerScreen/data/travelLogs";

type WorldAtlasTopology = Topology<{
  countries: GeometryCollection;
}>;

const countriesAtlas = countriesAtlasRaw as unknown as WorldAtlasTopology;
const COUNTRIES_FEATURE = feature(
  countriesAtlas,
  countriesAtlas.objects.countries
);
const COUNTRY_BORDERS = mesh(
  countriesAtlas,
  countriesAtlas.objects.countries,
  (a, b) => a !== b
);
const GRATICULE = geoGraticule10();
const SPHERE_OUTLINE: GeoSphere = { type: "Sphere" };

const INITIAL_ROTATION: [number, number] = [90, -39];
const INITIAL_ZOOM = 1.0;
const MIN_ZOOM = 0.85;
const MAX_ZOOM = 5.5;
const MAX_PITCH = 82;

interface StarSpec {
  xPct: number;
  yPct: number;
  size: number;
  alpha: number;
}

const STARFIELD: readonly StarSpec[] = Array.from({ length: 90 }, (_, i) => {
  const s1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  const s2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
  const s3 = Math.sin(i * 419.2 + 371.9) * 43758.5453;
  const r1 = s1 - Math.floor(s1);
  const r2 = s2 - Math.floor(s2);
  const r3 = s3 - Math.floor(s3);
  return {
    xPct: r1,
    yPct: r2,
    size: r3 > 0.84 ? 1.8 : r3 > 0.5 ? 1.25 : 0.9,
    alpha: 0.28 + r3 * 0.62,
  };
});

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function shortestAngleDelta(from: number, to: number): number {
  return ((((to - from) % 360) + 540) % 360) - 180;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export interface TravelGlobeHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  setZoomDelta: (delta: number) => void;
  resetView: () => void;
  flyTo: (location: TravelLocation) => void;
}

export interface TravelGlobeProps {
  theme: "xp" | "ipod";
  locations: readonly TravelLocation[];
  selectedLocationId: string | null;
  onSelectLocation: (location: TravelLocation) => void;
  onZoomChange?: (zoomPct: number) => void;
  onHoverLocation?: (location: TravelLocation | null) => void;
  onFocusInteract?: () => void;
  compact?: boolean;
}

const TravelGlobe = forwardRef<TravelGlobeHandle, TravelGlobeProps>(
  function TravelGlobe(
    {
      theme,
      locations,
      selectedLocationId,
      onSelectLocation,
      onZoomChange,
      onHoverLocation,
      onFocusInteract,
      compact = false,
    },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const pinRefs = useRef<Record<string, HTMLButtonElement | null>>({});

    const sizeRef = useRef<{ width: number; height: number }>({
      width: compact ? 300 : 640,
      height: compact ? 260 : 420,
    });
    const rotRef = useRef<[number, number]>([
      INITIAL_ROTATION[0],
      INITIAL_ROTATION[1],
    ]);
    const zoomRef = useRef(INITIAL_ZOOM);
    const velRef = useRef<[number, number]>([0, 0]);

    const inertiaRafRef = useRef<number | null>(null);
    const flyRafRef = useRef<number | null>(null);
    const drawRafRef = useRef<number | null>(null);

    const activePointersRef = useRef<Map<number, { x: number; y: number }>>(
      new Map()
    );
    const lastPinchDistRef = useRef<number | null>(null);
    const lastReportedZoomPctRef = useRef<number>(Math.round(INITIAL_ZOOM * 100));

    const [hoveredId, setHoveredId] = useState<string | null>(null);
    const [showLabelsByZoom, setShowLabelsByZoom] = useState(false);
    const [isDragging, setIsDragging] = useState(false);

    const selectedIdRef = useRef(selectedLocationId);
    const hoveredIdRef = useRef(hoveredId);
    const locationsRef = useRef(locations);
    const onZoomChangeRef = useRef(onZoomChange);
    const themeRef = useRef(theme);
    const compactRef = useRef(compact);

    useEffect(() => {
      selectedIdRef.current = selectedLocationId;
    }, [selectedLocationId]);
    useEffect(() => {
      hoveredIdRef.current = hoveredId;
    }, [hoveredId]);
    useEffect(() => {
      locationsRef.current = locations;
    }, [locations]);
    useEffect(() => {
      onZoomChangeRef.current = onZoomChange;
    }, [onZoomChange]);
    useEffect(() => {
      themeRef.current = theme;
    }, [theme]);
    useEffect(() => {
      compactRef.current = compact;
    }, [compact]);

    const flightArcs = useMemo<GeoJSON.FeatureCollection<GeoJSON.LineString>>(
      () => ({
        type: "FeatureCollection",
        features: locations.slice(0, -1).map((loc, idx) => ({
          type: "Feature",
          properties: {},
          geometry: {
            type: "LineString",
            coordinates: [loc.coordinates, locations[idx + 1].coordinates],
          },
        })),
      }),
      [locations]
    );
    const flightArcsRef = useRef(flightArcs);
    useEffect(() => {
      flightArcsRef.current = flightArcs;
    }, [flightArcs]);

    const reportZoomIfNeeded = useCallback((nextZoom: number) => {
      const pct = Math.round(nextZoom * 100);
      if (pct !== lastReportedZoomPctRef.current) {
        lastReportedZoomPctRef.current = pct;
        onZoomChangeRef.current?.(pct);
      }
      setShowLabelsByZoom(nextZoom >= 1.75);
    }, []);

    const drawFrame = useCallback(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const { width, height } = sizeRef.current;
      if (width <= 0 || height <= 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(width * dpr);
      const targetH = Math.round(height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cx = width / 2;
      const cy = height / 2;
      const baseRadius = Math.min(width, height) * (compactRef.current ? 0.43 : 0.41);
      const zoom = zoomRef.current;
      const radius = baseRadius * zoom;
      const [rotLon, rotLat] = rotRef.current;
      const isIpod = themeRef.current === "ipod";

      // 1. Space / Slate background
      const bgGrad = ctx.createRadialGradient(
        cx,
        cy,
        Math.max(10, radius * 0.25),
        cx,
        cy,
        Math.max(width, height) * 0.85
      );
      if (isIpod) {
        bgGrad.addColorStop(0, "#1c2a42");
        bgGrad.addColorStop(0.55, "#0f172a");
        bgGrad.addColorStop(1, "#060b16");
      } else {
        bgGrad.addColorStop(0, "#13294d");
        bgGrad.addColorStop(0.55, "#0b172d");
        bgGrad.addColorStop(1, "#040812");
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Subtle starfield
      for (const star of STARFIELD) {
        ctx.fillStyle = isIpod
          ? `rgba(226, 232, 240, ${(star.alpha * 0.65).toFixed(2)})`
          : `rgba(241, 245, 249, ${(star.alpha * 0.8).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(star.xPct * width, star.yPct * height, star.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Soft atmospheric halo
      const haloGrad = ctx.createRadialGradient(
        cx,
        cy,
        radius * 0.94,
        cx,
        cy,
        radius * 1.16
      );
      if (isIpod) {
        haloGrad.addColorStop(0, "rgba(125, 211, 252, 0.34)");
        haloGrad.addColorStop(0.5, "rgba(56, 189, 248, 0.12)");
        haloGrad.addColorStop(1, "rgba(15, 23, 42, 0)");
      } else {
        haloGrad.addColorStop(0, "rgba(96, 165, 250, 0.42)");
        haloGrad.addColorStop(0.55, "rgba(56, 189, 248, 0.14)");
        haloGrad.addColorStop(1, "rgba(10, 18, 36, 0)");
      }
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.16, 0, Math.PI * 2);
      ctx.fill();

      // Orthographic projection
      const projection = geoOrthographic()
        .scale(radius)
        .translate([cx, cy])
        .rotate([rotLon, rotLat, 0])
        .clipAngle(90);

      const path = geoPath(projection, ctx);

      // 3. Sunlit 3D ocean sphere (clipped)
      ctx.save();
      ctx.beginPath();
      path(SPHERE_OUTLINE);
      ctx.clip();

      const oceanGrad = ctx.createRadialGradient(
        cx - radius * 0.34,
        cy - radius * 0.36,
        radius * 0.08,
        cx,
        cy,
        radius * 1.05
      );
      if (isIpod) {
        oceanGrad.addColorStop(0, "#4b9ee8");
        oceanGrad.addColorStop(0.45, "#1f68b5");
        oceanGrad.addColorStop(0.85, "#103a70");
        oceanGrad.addColorStop(1, "#0a2244");
      } else {
        oceanGrad.addColorStop(0, "#50a6ff");
        oceanGrad.addColorStop(0.42, "#1c6bc4");
        oceanGrad.addColorStop(0.84, "#0f3d7c");
        oceanGrad.addColorStop(1, "#082047");
      }
      ctx.fillStyle = oceanGrad;
      ctx.fillRect(cx - radius - 2, cy - radius - 2, radius * 2 + 4, radius * 2 + 4);

      // 4. Curved lat/lon graticule
      ctx.beginPath();
      path(GRATICULE);
      ctx.strokeStyle = isIpod
        ? "rgba(224, 242, 254, 0.14)"
        : "rgba(186, 230, 253, 0.16)";
      ctx.lineWidth = Math.max(0.5, 0.75);
      ctx.stroke();

      // 5. Country landmasses + coastlines + interior borders
      ctx.beginPath();
      path(COUNTRIES_FEATURE);
      ctx.fillStyle = isIpod ? "#6db57e" : "#4da863";
      ctx.fill();
      ctx.strokeStyle = isIpod ? "#214b2f" : "#1d4b2b";
      ctx.lineWidth = Math.max(0.55, 0.75);
      ctx.stroke();

      ctx.beginPath();
      path(COUNTRY_BORDERS);
      ctx.strokeStyle = isIpod
        ? "rgba(20, 56, 33, 0.45)"
        : "rgba(15, 48, 28, 0.45)";
      ctx.lineWidth = 0.55;
      ctx.stroke();

      // 6. Geodesic dashed flight arcs between visited stops
      ctx.save();
      ctx.beginPath();
      path(flightArcsRef.current);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "rgba(254, 240, 138, 0.78)";
      ctx.lineWidth = compactRef.current ? 1.35 : 1.7;
      ctx.stroke();
      ctx.restore();

      // 7. Subtle specular limb sheen
      const sheenGrad = ctx.createRadialGradient(
        cx - radius * 0.35,
        cy - radius * 0.38,
        radius * 0.04,
        cx - radius * 0.12,
        cy - radius * 0.12,
        radius * 0.98
      );
      sheenGrad.addColorStop(0, "rgba(255, 255, 255, 0.24)");
      sheenGrad.addColorStop(0.38, "rgba(255, 255, 255, 0.05)");
      sheenGrad.addColorStop(0.85, "rgba(0, 0, 0, 0.06)");
      sheenGrad.addColorStop(1, "rgba(0, 6, 20, 0.4)");
      ctx.fillStyle = sheenGrad;
      ctx.fillRect(cx - radius - 2, cy - radius - 2, radius * 2 + 4, radius * 2 + 4);

      ctx.restore();

      // Crisp sphere edge rim
      ctx.beginPath();
      path(SPHERE_OUTLINE);
      ctx.strokeStyle = isIpod
        ? "rgba(186, 230, 253, 0.48)"
        : "rgba(147, 197, 253, 0.55)";
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Direct DOM Pin Projection Sync
      const viewCenter: [number, number] = [-rotLon, -rotLat];
      const activeSelectedId = selectedIdRef.current;
      const activeHoveredId = hoveredIdRef.current;

      for (const loc of locationsRef.current) {
        const el = pinRefs.current[loc.id];
        if (!el) continue;

        const dist = geoDistance(loc.coordinates, viewCenter);
        const projected = projection(loc.coordinates);

        if (!projected || dist >= Math.PI / 2 - 0.03) {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          continue;
        }

        const [px, py] = projected;
        const opacity = dist > 1.32 ? clamp((1.54 - dist) / 0.22, 0, 1) : 1;
        const isSelected = loc.id === activeSelectedId;
        const isHovered = loc.id === activeHoveredId;

        el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -100%)`;
        el.style.opacity = opacity.toFixed(3);
        el.style.pointerEvents = opacity > 0.1 ? "auto" : "none";
        el.style.zIndex = isSelected ? "30" : isHovered ? "25" : "15";
      }
    }, []);

    const scheduleDraw = useCallback(() => {
      if (drawRafRef.current !== null) return;
      drawRafRef.current = window.requestAnimationFrame(() => {
        drawRafRef.current = null;
        drawFrame();
      });
    }, [drawFrame]);

    const cancelAnimations = useCallback(() => {
      if (inertiaRafRef.current !== null) {
        window.cancelAnimationFrame(inertiaRafRef.current);
        inertiaRafRef.current = null;
      }
      if (flyRafRef.current !== null) {
        window.cancelAnimationFrame(flyRafRef.current);
        flyRafRef.current = null;
      }
    }, []);

    const startInertia = useCallback(() => {
      if (inertiaRafRef.current !== null) {
        window.cancelAnimationFrame(inertiaRafRef.current);
        inertiaRafRef.current = null;
      }

      const step = () => {
        velRef.current = [velRef.current[0] * 0.9, velRef.current[1] * 0.9];
        const [vx, vy] = velRef.current;
        if (Math.abs(vx) < 0.025 && Math.abs(vy) < 0.025) {
          velRef.current = [0, 0];
          inertiaRafRef.current = null;
          return;
        }
        rotRef.current = [
          rotRef.current[0] + vx,
          clamp(rotRef.current[1] + vy, -MAX_PITCH, MAX_PITCH),
        ];
        drawFrame();
        inertiaRafRef.current = window.requestAnimationFrame(step);
      };

      inertiaRafRef.current = window.requestAnimationFrame(step);
    }, [drawFrame]);

    const animateTo = useCallback(
      (targetRot: [number, number], targetZoom: number) => {
        cancelAnimations();
        velRef.current = [0, 0];

        const startLon = rotRef.current[0];
        const startLat = rotRef.current[1];
        const startZoom = zoomRef.current;
        const deltaLon = shortestAngleDelta(startLon, targetRot[0]);
        const deltaLat = targetRot[1] - startLat;
        const clampedZoom = clamp(targetZoom, MIN_ZOOM, MAX_ZOOM);
        const startTime = performance.now();
        const duration = 550;

        const tick = (now: number) => {
          const t = clamp((now - startTime) / duration, 0, 1);
          const eased = easeOutCubic(t);
          rotRef.current = [
            startLon + deltaLon * eased,
            clamp(startLat + deltaLat * eased, -MAX_PITCH, MAX_PITCH),
          ];
          zoomRef.current = startZoom + (clampedZoom - startZoom) * eased;
          reportZoomIfNeeded(zoomRef.current);
          drawFrame();

          if (t < 1) {
            flyRafRef.current = window.requestAnimationFrame(tick);
          } else {
            flyRafRef.current = null;
          }
        };

        flyRafRef.current = window.requestAnimationFrame(tick);
      },
      [cancelAnimations, drawFrame, reportZoomIfNeeded]
    );

    const flyTo = useCallback(
      (location: TravelLocation) => {
        const [lon, lat] = location.coordinates;
        const targetZoom = Math.max(
          zoomRef.current,
          compactRef.current ? 1.55 : 1.75
        );
        animateTo([-lon, -lat], targetZoom);
      },
      [animateTo]
    );

    const applyZoomFactor = useCallback(
      (factor: number) => {
        cancelAnimations();
        const nextZoom = clamp(zoomRef.current * factor, MIN_ZOOM, MAX_ZOOM);
        zoomRef.current = nextZoom;
        reportZoomIfNeeded(nextZoom);
        scheduleDraw();
      },
      [cancelAnimations, reportZoomIfNeeded, scheduleDraw]
    );

    useImperativeHandle(
      ref,
      () => ({
        zoomIn: () => applyZoomFactor(1.28),
        zoomOut: () => applyZoomFactor(1 / 1.28),
        setZoomDelta: (delta: number) => applyZoomFactor(Math.exp(delta)),
        resetView: () => animateTo(INITIAL_ROTATION, INITIAL_ZOOM),
        flyTo,
      }),
      [animateTo, applyZoomFactor, flyTo]
    );

    // Re-draw when selection/hover/theme changes
    useEffect(() => {
      scheduleDraw();
    }, [selectedLocationId, hoveredId, theme, compact, locations, scheduleDraw]);

    // Size observer + cleanup
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const updateSize = () => {
        const rect = container.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          sizeRef.current = { width: rect.width, height: rect.height };
          drawFrame();
        }
      };

      updateSize();
      const observer = new ResizeObserver(updateSize);
      observer.observe(container);

      return () => {
        observer.disconnect();
        cancelAnimations();
        if (drawRafRef.current !== null) {
          window.cancelAnimationFrame(drawRafRef.current);
          drawRafRef.current = null;
        }
      };
    }, [cancelAnimations, drawFrame]);

    // Non-passive wheel listener for scroll zoom & trackpad pinch (ctrlKey)
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const handleWheel = (e: WheelEvent) => {
        e.preventDefault();
        e.stopPropagation();
        onFocusInteract?.();
        cancelAnimations();
        velRef.current = [0, 0];

        const factor = e.ctrlKey ? 0.012 : 0.0022;
        const clampedDelta = clamp(e.deltaY, -180, 180);
        const nextZoom = clamp(
          zoomRef.current * Math.exp(-clampedDelta * factor),
          MIN_ZOOM,
          MAX_ZOOM
        );
        zoomRef.current = nextZoom;
        reportZoomIfNeeded(nextZoom);
        scheduleDraw();
      };

      container.addEventListener("wheel", handleWheel, { passive: false });
      return () => {
        container.removeEventListener("wheel", handleWheel);
      };
    }, [cancelAnimations, onFocusInteract, reportZoomIfNeeded, scheduleDraw]);

    const getPinchDistance = (
      pointers: Map<number, { x: number; y: number }>
    ): number | null => {
      const list = Array.from(pointers.values());
      if (list.length < 2) return null;
      const dx = list[1].x - list[0].x;
      const dy = list[1].y - list[0].y;
      return Math.hypot(dx, dy);
    };

    const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
      e.stopPropagation();
      onFocusInteract?.();
      cancelAnimations();
      velRef.current = [0, 0];

      activePointersRef.current.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
      });

      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic pointer events
      }

      if (activePointersRef.current.size === 1) {
        setIsDragging(true);
        lastPinchDistRef.current = null;
      } else if (activePointersRef.current.size === 2) {
        setIsDragging(false);
        lastPinchDistRef.current = getPinchDistance(activePointersRef.current);
      }
    };

    const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
      const pointers = activePointersRef.current;
      const prev = pointers.get(e.pointerId);
      if (!prev) return;

      e.stopPropagation();
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size >= 2) {
        const nextDist = getPinchDistance(pointers);
        if (
          nextDist !== null &&
          lastPinchDistRef.current !== null &&
          lastPinchDistRef.current > 0
        ) {
          const ratio = nextDist / lastPinchDistRef.current;
          const nextZoom = clamp(zoomRef.current * ratio, MIN_ZOOM, MAX_ZOOM);
          zoomRef.current = nextZoom;
          reportZoomIfNeeded(nextZoom);
          scheduleDraw();
        }
        lastPinchDistRef.current = nextDist;
        return;
      }

      const degPerPx = 0.34 / zoomRef.current;
      const dLon = dx * degPerPx;
      const dLat = -dy * degPerPx;

      rotRef.current = [
        rotRef.current[0] + dLon,
        clamp(rotRef.current[1] + dLat, -MAX_PITCH, MAX_PITCH),
      ];
      velRef.current = [dLon * 0.78, dLat * 0.78];
      scheduleDraw();
    };

    const handlePointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
      const pointers = activePointersRef.current;
      if (!pointers.has(e.pointerId)) return;

      e.stopPropagation();
      pointers.delete(e.pointerId);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if not captured
      }

      if (pointers.size === 1) {
        // Returning from 2-finger pinch to 1 finger: reset pinch distance cleanly
        lastPinchDistRef.current = null;
        velRef.current = [0, 0];
        setIsDragging(true);
      } else if (pointers.size === 0) {
        lastPinchDistRef.current = null;
        setIsDragging(false);
        const [vx, vy] = velRef.current;
        if (Math.abs(vx) >= 0.08 || Math.abs(vy) >= 0.08) {
          startInertia();
        }
      }
    };

    const stopMouseDown = (e: ReactMouseEvent<HTMLDivElement>) => {
      e.stopPropagation();
      onFocusInteract?.();
    };

    const stopTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
      e.stopPropagation();
    };

    return (
      <div
        ref={containerRef}
        onMouseDown={stopMouseDown}
        onTouchStart={stopTouchStart}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        style={{ touchAction: "none" }}
        className={`relative w-full h-full overflow-hidden select-none ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        <canvas
          ref={canvasRef}
          aria-label="Interactive 3D travel globe"
          className="block w-full h-full pointer-events-none"
        />

        {/* 3D-projected clickable location pins */}
        {locations.map((loc) => {
          const isSelected = loc.id === selectedLocationId;
          const isHovered = loc.id === hoveredId;
          const showLabel = isSelected || isHovered || showLabelsByZoom;
          const pinSize = compact
            ? isSelected
              ? 22
              : 18
            : isSelected
            ? 28
            : 23;

          return (
            <button
              key={loc.id}
              ref={(node) => {
                pinRefs.current[loc.id] = node;
              }}
              type="button"
              data-travel-pin={loc.id}
              aria-label={`Open travel log for ${loc.name}`}
              title={loc.name}
              onPointerDown={(e) => {
                if (e.isPrimary) e.stopPropagation();
              }}
              onMouseDown={(e) => {
                e.stopPropagation();
                onFocusInteract?.();
              }}
              onMouseEnter={() => {
                setHoveredId(loc.id);
                onHoverLocation?.(loc);
              }}
              onMouseLeave={() => {
                setHoveredId((prev) => (prev === loc.id ? null : prev));
                onHoverLocation?.(null);
              }}
              onClick={(e) => {
                e.stopPropagation();
                flyTo(loc);
                onSelectLocation(loc);
              }}
              style={{
                opacity: 0,
                pointerEvents: "none",
                willChange: "transform, opacity",
              }}
              className="group absolute top-0 left-0 flex flex-col items-center bg-transparent border-0 p-0 cursor-pointer focus:outline-none"
            >
              {showLabel && (
                <span
                  className={`mb-0.5 whitespace-nowrap rounded px-1.5 py-[1px] font-bold shadow-[0_2px_6px_rgba(0,0,0,0.45)] pointer-events-none ${
                    compact ? "text-[9px]" : "text-[10px]"
                  } ${
                    theme === "ipod"
                      ? isSelected
                        ? "bg-[#18181b] text-white border border-white/80"
                        : "bg-white/95 text-[#18181b] border border-[#71717a]"
                      : isSelected
                      ? "bg-[#0054e3] text-white border border-white"
                      : "bg-[#fffdf0]/95 text-[#1e293b] border border-[#334155]/60"
                  }`}
                >
                  {compact || (!isSelected && !isHovered) ? loc.shortName : loc.name}
                </span>
              )}

              <span className="relative flex items-center justify-center">
                {isSelected && (
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: loc.pinColor }}
                    className="absolute bottom-0 w-3 h-3 rounded-full opacity-55 animate-ping"
                  />
                )}
                <svg
                  viewBox="0 0 24 30"
                  width={pinSize}
                  height={Math.round(pinSize * 1.25)}
                  aria-hidden="true"
                  className={`drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)] transition-transform duration-150 ${
                    isSelected
                      ? "scale-110"
                      : isHovered
                      ? "scale-110 -translate-y-0.5"
                      : ""
                  }`}
                >
                  <path
                    d="M12 1.5C6.75 1.5 2.5 5.65 2.5 10.8C2.5 17.7 12 28.5 12 28.5C12 28.5 21.5 17.7 21.5 10.8C21.5 5.65 17.25 1.5 12 1.5Z"
                    fill={loc.pinColor}
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                  <circle cx="12" cy="10.8" r="4" fill="#ffffff" />
                  <circle cx="12" cy="10.8" r="1.7" fill={loc.pinColor} />
                </svg>
              </span>
            </button>
          );
        })}
      </div>
    );
  }
);

export default TravelGlobe;
