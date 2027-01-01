"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import TravelGlobe, {
  type TravelGlobeHandle,
} from "@/app/_computerScreen/components/travelGlobe";
import {
  TRAVEL_LOCATIONS,
  type TravelLocation,
} from "@/app/_computerScreen/data/travelLogs";

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export default function TravelLogsPage({
  onFocusWindow,
}: {
  onFocusWindow?: () => void;
}) {
  const globeRef = useRef<TravelGlobeHandle>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const miniRef = useRef<HTMLDivElement>(null);

  const [selectedLocation, setSelectedLocation] =
    useState<TravelLocation | null>(null);
  const [hoveredLocation, setHoveredLocation] =
    useState<TravelLocation | null>(null);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [zoomPct, setZoomPct] = useState(100);
  const [miniOffset, setMiniOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });

  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const openLocation = useCallback(
    (loc: TravelLocation, shouldFly = false) => {
      setSelectedLocation(loc);
      setPhotoIndex(0);
      setMiniOffset({ x: 0, y: 0 });
      if (shouldFly) {
        globeRef.current?.flyTo(loc);
      }
      onFocusWindow?.();
    },
    [onFocusWindow]
  );

  const handleCloseMini = useCallback(() => {
    setSelectedLocation(null);
    setMiniOffset({ x: 0, y: 0 });
  }, []);

  const handleCycleLocation = useCallback(
    (step: number) => {
      if (!selectedLocation) return;
      const idx = TRAVEL_LOCATIONS.findIndex(
        (l) => l.id === selectedLocation.id
      );
      if (idx === -1) return;
      const next =
        TRAVEL_LOCATIONS[
          (idx + step + TRAVEL_LOCATIONS.length) % TRAVEL_LOCATIONS.length
        ];
      openLocation(next, true);
    },
    [openLocation, selectedLocation]
  );

  // Clamp mini window offset whenever the outer stage resizes
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const clampOffset = () => {
      const mini = miniRef.current;
      if (!mini) return;
      const maxX = Math.max(0, stage.clientWidth - mini.offsetWidth - 20);
      const maxY = Math.max(0, stage.clientHeight - mini.offsetHeight - 20);
      setMiniOffset((prev) => {
        const nextX = clamp(prev.x, -maxX, 0);
        const nextY = clamp(prev.y, 0, maxY);
        return nextX === prev.x && nextY === prev.y
          ? prev
          : { x: nextX, y: nextY };
      });
    };

    const observer = new ResizeObserver(clampOffset);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [selectedLocation]);

  const handleMiniHeaderPointerDown = (
    e: ReactPointerEvent<HTMLDivElement>
  ) => {
    if ((e.target as HTMLElement | null)?.closest("button")) return;
    e.preventDefault();
    e.stopPropagation();
    onFocusWindow?.();

    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: miniOffset.x,
      originY: miniOffset.y,
    };

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events
    }
  };

  const handleMiniHeaderPointerMove = (
    e: ReactPointerEvent<HTMLDivElement>
  ) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    e.stopPropagation();

    const stage = stageRef.current;
    const mini = miniRef.current;
    const maxLeftShift =
      stage && mini ? Math.max(0, stage.clientWidth - mini.offsetWidth - 20) : 260;
    const maxDownShift =
      stage && mini ? Math.max(0, stage.clientHeight - mini.offsetHeight - 20) : 200;

    const nextX = clamp(
      drag.originX + (e.clientX - drag.startX),
      -maxLeftShift,
      0
    );
    const nextY = clamp(
      drag.originY + (e.clientY - drag.startY),
      0,
      maxDownShift
    );
    setMiniOffset({ x: nextX, y: nextY });
  };

  const handleMiniHeaderPointerEnd = (
    e: ReactPointerEvent<HTMLDivElement>
  ) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    e.stopPropagation();
    dragStateRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if not captured
    }
  };

  const activePhoto = selectedLocation
    ? selectedLocation.photos[photoIndex % selectedLocation.photos.length] ??
      selectedLocation.photos[0]
    : null;
  const activeIdx = selectedLocation
    ? TRAVEL_LOCATIONS.findIndex((l) => l.id === selectedLocation.id)
    : -1;
  const statusLocation = hoveredLocation ?? selectedLocation;

  return (
    <div
      className="@container relative flex flex-col w-full h-full bg-[#091224] overflow-hidden select-none text-black"
      onMouseDown={(e) => {
        e.stopPropagation();
        onFocusWindow?.();
      }}
      onTouchStart={(e) => {
        e.stopPropagation();
        onFocusWindow?.();
      }}
    >
      {/* ================= TOP CLASSIC XP TOOLBAR ================= */}
      <div className="shrink-0 bg-[#ece9d8] border-b border-[#aca899] px-2 py-1.5 flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
          <div className="flex items-center gap-1 pr-1.5 border-r border-[#aca899]">
            <img
              src="/media/osScreen/travellogsicon.svg"
              alt=""
              aria-hidden="true"
              className="w-4 h-4 [image-rendering:pixelated] shrink-0"
            />
            <span className="text-[12px] font-bold text-[#003399] whitespace-nowrap">
              Travel Logs
            </span>
            <span className="text-[10px] font-semibold bg-[#dce8ff] text-[#003399] border border-[#8daef0] rounded-[2px] px-1.5 py-[1px] whitespace-nowrap">
              {TRAVEL_LOCATIONS.length} Places
            </span>
          </div>

          {/* Quick-jump chips */}
          <div className="flex items-center gap-1 flex-wrap">
            {TRAVEL_LOCATIONS.map((loc) => {
              const isSelected = selectedLocation?.id === loc.id;
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => openLocation(loc, true)}
                  className={`flex items-center gap-1 px-1.5 py-[2px] text-[10px] font-bold rounded-[2px] border cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-[#316ac5] text-white border-[#003c74]"
                      : "bg-[#f8f7f2] text-[#1f2937] border-[#aca899] hover:bg-[#e8f0ff]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: loc.pinColor }}
                    className="w-2 h-2 rounded-full border border-black/25 shrink-0"
                  />
                  <span className="whitespace-nowrap">{loc.shortName}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Zoom controls */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            aria-label="Zoom out globe"
            onClick={() => globeRef.current?.zoomOut()}
            className="win98-bevel bg-[#ece9d8] hover:bg-[#f4f2e8] active:win98-inset w-6 h-5 flex items-center justify-center text-[13px] font-bold leading-none cursor-pointer"
          >
            −
          </button>
          <span
            aria-label="Globe zoom level"
            className="win98-inset bg-white px-1.5 h-5 flex items-center justify-center text-[10px] font-mono font-bold text-[#1f2937] min-w-[42px]"
          >
            {zoomPct}%
          </span>
          <button
            type="button"
            aria-label="Zoom in globe"
            onClick={() => globeRef.current?.zoomIn()}
            className="win98-bevel bg-[#ece9d8] hover:bg-[#f4f2e8] active:win98-inset w-6 h-5 flex items-center justify-center text-[13px] font-bold leading-none cursor-pointer"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => {
              globeRef.current?.resetView();
              onFocusWindow?.();
            }}
            className="win98-bevel bg-[#ece9d8] hover:bg-[#f4f2e8] active:win98-inset px-2 h-5 flex items-center justify-center text-[10px] font-bold cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>

      {/* ================= INTERACTIVE GLOBE STAGE ================= */}
      <div
        ref={stageRef}
        className="relative flex-1 min-h-0 overflow-hidden bg-[#040812]"
      >
        <TravelGlobe
          ref={globeRef}
          theme="xp"
          locations={TRAVEL_LOCATIONS}
          selectedLocationId={selectedLocation?.id ?? null}
          onSelectLocation={(loc) => openLocation(loc, false)}
          onZoomChange={setZoomPct}
          onHoverLocation={setHoveredLocation}
          onFocusInteract={onFocusWindow}
        />

        {/* Subtle bottom-left HUD hint */}
        <div className="pointer-events-none absolute left-2.5 bottom-2.5 z-10 max-w-[calc(100%-20px)] rounded-[3px] bg-black/55 border border-white/20 px-2 py-1 text-[10px] text-sky-100/90 backdrop-blur-[2px]">
          Drag to rotate &bull; Scroll or pinch to zoom &bull; Click a pin
        </div>

        {/* ================= FLOATING XP MINI LOCATION WINDOW ================= */}
        {selectedLocation && (
          <div
            ref={miniRef}
            role="dialog"
            aria-label={`${selectedLocation.name} travel log`}
            onMouseDown={(e) => {
              e.stopPropagation();
              onFocusWindow?.();
            }}
            onTouchStart={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
            style={{
              transform: `translate3d(${miniOffset.x.toFixed(1)}px, ${miniOffset.y.toFixed(1)}px, 0)`,
            }}
            className="absolute top-2.5 right-2.5 z-40 flex flex-col w-[min(340px,calc(100%-20px))] max-h-[calc(100%-20px)] bg-[#0054e3] p-[3px] pt-0 border border-[#003c74] rounded-t-[7px] rounded-b-[3px] shadow-[0_12px_32px_rgba(0,0,0,0.65)] overflow-hidden"
          >
            {/* Draggable mini XP title bar */}
            <div
              onPointerDown={handleMiniHeaderPointerDown}
              onPointerMove={handleMiniHeaderPointerMove}
              onPointerUp={handleMiniHeaderPointerEnd}
              onPointerCancel={handleMiniHeaderPointerEnd}
              className="shrink-0 flex items-center justify-between gap-2 h-[26px] px-1.5 rounded-t-[5px] cursor-move select-none"
              style={{
                background:
                  "linear-gradient(180deg, #3c8cf8 0%, #0058ee 14%, #0055e5 55%, #0046c7 88%, #0066ff 100%)",
                boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.45)",
                touchAction: "none",
              }}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: selectedLocation.pinColor }}
                  className="w-2.5 h-2.5 rounded-full border border-white shrink-0"
                />
                <span className="text-[11px] font-bold text-white truncate [text-shadow:1px_1px_1px_#00246b]">
                  {selectedLocation.name}
                </span>
              </div>

              <button
                type="button"
                aria-label="Close location window"
                onClick={handleCloseMini}
                className="w-[18px] h-[18px] rounded-[3px] border border-white/90 flex items-center justify-center hover:brightness-110 active:brightness-90 cursor-pointer shrink-0"
                style={{
                  background:
                    "linear-gradient(180deg, #f38b75 0%, #e14b2e 48%, #c73215 52%, #e6593d 100%)",
                  boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.6)",
                }}
              >
                <svg
                  viewBox="0 0 12 12"
                  className="w-2.5 h-2.5 pointer-events-none"
                  aria-hidden="true"
                >
                  <path
                    d="M2.5 2.5L9.5 9.5M9.5 2.5L2.5 9.5"
                    stroke="#ffffff"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>

            {/* Scrollable mini-window body */}
            <div className="flex-1 min-h-0 overflow-y-auto bg-[#ece9d8] border-t border-white p-2 space-y-2 scrollbar-retro">
              {/* Place header & basic info */}
              <div className="win98-bevel bg-white p-2 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-[14px] font-bold leading-tight text-[#003399]">
                      {selectedLocation.name}
                    </h2>
                    <p className="text-[11px] font-semibold text-[#475569]">
                      {selectedLocation.region}
                    </p>
                  </div>
                  <span className="shrink-0 text-[9px] font-bold uppercase tracking-wide bg-[#eef4ff] text-[#1e40af] border border-[#93c5fd] rounded-[2px] px-1.5 py-0.5">
                    {selectedLocation.category}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1 text-[10px] pt-1 border-t border-[#e2e8f0]">
                  <div className="bg-[#f8fafc] border border-[#cbd5e1] px-1.5 py-1">
                    <span className="block text-[9px] uppercase text-[#64748b] font-bold">
                      Coords
                    </span>
                    <span className="font-mono font-bold text-[#0f172a]">
                      {selectedLocation.coordinatesLabel}
                    </span>
                  </div>
                  <div className="bg-[#f8fafc] border border-[#cbd5e1] px-1.5 py-1">
                    <span className="block text-[9px] uppercase text-[#64748b] font-bold">
                      {selectedLocation.elevationOrStat.label}
                    </span>
                    <span className="font-bold text-[#0f172a]">
                      {selectedLocation.elevationOrStat.value}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1 pt-0.5">
                  <span className="text-[9px] font-bold text-[#334155] mr-0.5">
                    {selectedLocation.visitedLabel}:
                  </span>
                  {selectedLocation.highlights.map((tag) => (
                    <span
                      key={tag}
                      className="text-[9px] bg-[#fef3c7] border border-[#f59e0b]/60 text-[#78350f] px-1.5 py-[1px] rounded-[2px] font-semibold"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Photo gallery */}
              {activePhoto && (
                <div className="win98-bevel bg-[#d4d0c8] p-1.5 space-y-1.5">
                  <div className="relative w-full aspect-[16/10] overflow-hidden win98-inset bg-[#0f172a]">
                    <img
                      src={activePhoto.src}
                      alt={activePhoto.caption}
                      draggable={false}
                      className="w-full h-full object-cover select-none"
                    />
                    <span className="absolute top-1.5 right-1.5 rounded-[2px] bg-black/70 border border-white/25 px-1.5 py-[1px] text-[9px] font-mono text-white">
                      {photoIndex + 1} / {selectedLocation.photos.length}
                    </span>

                    {selectedLocation.photos.length > 1 && (
                      <>
                        <button
                          type="button"
                          aria-label="Previous photo"
                          onClick={() =>
                            setPhotoIndex(
                              (prev) =>
                                (prev - 1 + selectedLocation.photos.length) %
                                selectedLocation.photos.length
                            )
                          }
                          className="absolute left-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/40 flex items-center justify-center text-[13px] font-bold cursor-pointer"
                        >
                          ‹
                        </button>
                        <button
                          type="button"
                          aria-label="Next photo"
                          onClick={() =>
                            setPhotoIndex(
                              (prev) =>
                                (prev + 1) % selectedLocation.photos.length
                            )
                          }
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/40 flex items-center justify-center text-[13px] font-bold cursor-pointer"
                        >
                          ›
                        </button>
                      </>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <p className="text-[10px] leading-snug text-[#1e293b] italic">
                      {activePhoto.caption}
                    </p>
                    {selectedLocation.photos.length > 1 && (
                      <div className="flex items-center gap-1 shrink-0">
                        {selectedLocation.photos.map((photo, idx) => (
                          <button
                            key={photo.src}
                            type="button"
                            aria-label={`View photo ${idx + 1}`}
                            onClick={() => setPhotoIndex(idx)}
                            className={`w-2.5 h-2.5 rounded-full border cursor-pointer ${
                              idx === photoIndex
                                ? "bg-[#0054e3] border-[#00246b]"
                                : "bg-white border-[#64748b]"
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Blog description */}
              <div className="win98-inset bg-[#fffdf5] border border-[#cfc6a4] p-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2 border-b border-[#e5dec3] pb-1">
                  <h3 className="text-[12px] font-bold text-[#4a3511]">
                    {selectedLocation.blogTitle}
                  </h3>
                  <span className="text-[9px] font-mono uppercase text-[#78716c]">
                    Log #{activeIdx + 1}
                  </span>
                </div>
                <div className="space-y-1.5 text-[11px] leading-relaxed text-[#292524] select-text">
                  {selectedLocation.blog.map((paragraph, i) => (
                    <p key={i}>{paragraph}</p>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer Prev / Next stop navigation */}
            <div className="shrink-0 bg-[#ece9d8] border-t border-[#aca899] px-2 py-1 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => handleCycleLocation(-1)}
                className="win98-bevel bg-[#ece9d8] hover:bg-[#f4f2e8] active:win98-inset px-2 py-0.5 text-[10px] font-bold cursor-pointer"
              >
                ← Prev Stop
              </button>
              <span className="text-[9px] font-mono text-[#475569]">
                Stop {activeIdx + 1} of {TRAVEL_LOCATIONS.length}
              </span>
              <button
                type="button"
                onClick={() => handleCycleLocation(1)}
                className="win98-bevel bg-[#ece9d8] hover:bg-[#f4f2e8] active:win98-inset px-2 py-0.5 text-[10px] font-bold cursor-pointer"
              >
                Next Stop →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ================= BOTTOM CLASSIC XP STATUS BAR ================= */}
      <div className="shrink-0 bg-[#ece9d8] border-t border-[#aca899] px-2 py-0.5 flex items-center justify-between gap-2 text-[10px] text-[#333333]">
        <span className="truncate">
          {statusLocation
            ? `${statusLocation.name} (${statusLocation.coordinatesLabel})`
            : "Ready — Click any pin on the globe to read my travel log"}
        </span>
        <div className="flex items-center gap-2 shrink-0 font-mono">
          <span>{zoomPct}%</span>
          <span className="border-l border-[#aca899] pl-2">
            {TRAVEL_LOCATIONS.length} Stops Logged
          </span>
        </div>
      </div>
    </div>
  );
}
