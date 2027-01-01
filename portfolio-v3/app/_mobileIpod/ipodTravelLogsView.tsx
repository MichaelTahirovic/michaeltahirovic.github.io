"use client";

import {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import TravelGlobe, {
  type TravelGlobeHandle,
} from "@/app/_computerScreen/components/travelGlobe";
import {
  TRAVEL_LOCATIONS,
  type TravelLocation,
} from "@/app/_computerScreen/data/travelLogs";
import {
  IPOD_BTN,
  IPOD_CARD,
  IPOD_FONT_FAMILY,
  IPOD_PILL,
} from "./ipodUi";

export interface IpodTravelLogsHandle {
  handleWheelDelta: (delta: number) => void;
  handleCenterSelect: () => void;
  hasOpenSheet: () => boolean;
  closeSheet: () => void;
}

const IpodTravelLogsView = forwardRef<IpodTravelLogsHandle>(
  function IpodTravelLogsView(_props, ref) {
    const globeRef = useRef<TravelGlobeHandle>(null);
    const sheetScrollRef = useRef<HTMLDivElement>(null);

    const [selectedLocation, setSelectedLocation] =
      useState<TravelLocation | null>(null);
    const [photoIndex, setPhotoIndex] = useState(0);
    const [zoomPct, setZoomPct] = useState(100);

    const openLocation = useCallback((loc: TravelLocation, shouldFly: boolean) => {
      setSelectedLocation(loc);
      setPhotoIndex(0);
      if (shouldFly) {
        globeRef.current?.flyTo(loc);
      }
      if (sheetScrollRef.current) {
        sheetScrollRef.current.scrollTop = 0;
      }
    }, []);

    const closeSheet = useCallback(() => {
      setSelectedLocation(null);
    }, []);

    const cycleLocation = useCallback(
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

    useImperativeHandle(
      ref,
      () => ({
        handleWheelDelta: (delta: number) => {
          if (selectedLocation && sheetScrollRef.current) {
            sheetScrollRef.current.scrollBy({
              top: delta * 54,
              behavior: "auto",
            });
          } else {
            globeRef.current?.setZoomDelta(delta > 0 ? 0.14 : -0.14);
          }
        },
        handleCenterSelect: () => {
          if (selectedLocation) {
            closeSheet();
          } else {
            openLocation(TRAVEL_LOCATIONS[0], true);
          }
        },
        hasOpenSheet: () => selectedLocation !== null,
        closeSheet,
      }),
      [closeSheet, openLocation, selectedLocation]
    );

    const activePhoto = selectedLocation
      ? selectedLocation.photos[photoIndex % selectedLocation.photos.length] ??
        selectedLocation.photos[0]
      : null;
    const activeIdx = selectedLocation
      ? TRAVEL_LOCATIONS.findIndex((l) => l.id === selectedLocation.id)
      : -1;

    return (
      <div
        className="relative flex flex-col w-full h-full bg-[#091224] overflow-hidden select-none"
        style={{ fontFamily: IPOD_FONT_FAMILY }}
      >
        {/* Classic Apple brushed-silver top toolbar */}
        <div
          className="shrink-0 flex items-center justify-between gap-1.5 px-2 py-1 border-b border-[#a1a1aa]"
          style={{
            background:
              "linear-gradient(180deg, #fafafa 0%, #ececef 50%, #e1e1e5 51%, #ededf0 100%)",
          }}
        >
          <div className="flex items-center gap-1 overflow-x-auto min-w-0 flex-1 py-0.5">
            {TRAVEL_LOCATIONS.map((loc) => {
              const isSelected = selectedLocation?.id === loc.id;
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => openLocation(loc, true)}
                  className={`shrink-0 flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-semibold border cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-gradient-to-b from-[#52525b] to-[#27272a] text-white border-[#18181b]"
                      : "bg-white text-[#18181b] border-[#a1a1aa] hover:bg-[#e4e4e7]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: loc.pinColor }}
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                  />
                  <span>{loc.shortName}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              aria-label="Zoom out globe"
              onClick={() => globeRef.current?.zoomOut()}
              className={`${IPOD_BTN} w-5 h-5 flex items-center justify-center text-[11px] font-bold leading-none`}
            >
              −
            </button>
            <button
              type="button"
              aria-label="Zoom in globe"
              onClick={() => globeRef.current?.zoomIn()}
              className={`${IPOD_BTN} w-5 h-5 flex items-center justify-center text-[11px] font-bold leading-none`}
            >
              +
            </button>
          </div>
        </div>

        {/* Full-height globe stage */}
        <div className="relative flex-1 min-h-0 overflow-hidden">
          <TravelGlobe
            ref={globeRef}
            theme="ipod"
            compact
            locations={TRAVEL_LOCATIONS}
            selectedLocationId={selectedLocation?.id ?? null}
            onSelectLocation={(loc) => openLocation(loc, false)}
            onZoomChange={setZoomPct}
          />

          {/* Compact bottom hint pill */}
          <div className="pointer-events-none absolute bottom-1.5 inset-x-1.5 z-10 flex items-center justify-between gap-2 px-2 py-0.5 rounded-full bg-black/55 border border-white/20 text-[8.5px] text-white/90">
            <span className="truncate">Drag &bull; Pinch &bull; Tap a pin</span>
            <span className="font-mono shrink-0">{zoomPct}%</span>
          </div>

          {/* Mini iPod Location Sheet */}
          {selectedLocation && (
            <div
              role="dialog"
              aria-label={`${selectedLocation.name} travel log`}
              className="absolute inset-2 z-40 flex flex-col rounded-[9px] border border-[#71717a] bg-[#f4f4f5] shadow-[0_12px_28px_rgba(0,0,0,0.65)] overflow-hidden"
            >
              {/* Sheet brushed header */}
              <div
                className="shrink-0 flex items-center justify-between gap-2 px-2.5 py-1.5 border-b border-[#a1a1aa]"
                style={{
                  background:
                    "linear-gradient(180deg, #fafafa 0%, #ececef 50%, #dfdfe4 51%, #ededf0 100%)",
                }}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: selectedLocation.pinColor }}
                    className="w-2 h-2 rounded-full border border-black/25 shrink-0"
                  />
                  <span className="text-[11px] font-bold text-[#18181b] truncate">
                    {selectedLocation.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={closeSheet}
                  className={`${IPOD_BTN} px-2 py-0.5 text-[9px] font-semibold shrink-0`}
                >
                  Close
                </button>
              </div>

              {/* Scrollable content */}
              <div
                ref={sheetScrollRef}
                className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-2 space-y-2"
              >
                {/* Basic info card */}
                <div className={`${IPOD_CARD} p-2 space-y-1.5`}>
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="min-w-0">
                      <h2 className="text-[12px] font-bold leading-tight text-[#18181b]">
                        {selectedLocation.name}
                      </h2>
                      <p className="text-[10px] text-[#52525b]">
                        {selectedLocation.region}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#f4f4f5] border border-[#d4d4d8] px-1.5 py-0.5 text-[8.5px] font-semibold text-[#3f3f46]">
                      {selectedLocation.category}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-1 text-[9px] pt-1 border-t border-[#e4e4e7]">
                    <div className="rounded-[4px] bg-[#fafafa] border border-[#e4e4e7] px-1.5 py-1">
                      <span className="block text-[8px] uppercase text-[#71717a] font-semibold">
                        Coords
                      </span>
                      <span className="font-mono font-semibold text-[#18181b]">
                        {selectedLocation.coordinatesLabel}
                      </span>
                    </div>
                    <div className="rounded-[4px] bg-[#fafafa] border border-[#e4e4e7] px-1.5 py-1">
                      <span className="block text-[8px] uppercase text-[#71717a] font-semibold">
                        {selectedLocation.elevationOrStat.label}
                      </span>
                      <span className="font-semibold text-[#18181b]">
                        {selectedLocation.elevationOrStat.value}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {selectedLocation.highlights.map((tag) => (
                      <span key={tag} className={`${IPOD_PILL} text-[8.5px] px-1.5 py-[1px]`}>
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Photos */}
                {activePhoto && (
                  <div className={`${IPOD_CARD} p-1.5 space-y-1`}>
                    <div className="relative w-full aspect-[16/10] rounded-[5px] overflow-hidden bg-[#0f172a] border border-[#d4d4d8]">
                      <img
                        src={activePhoto.src}
                        alt={activePhoto.caption}
                        draggable={false}
                        className="w-full h-full object-cover select-none"
                      />
                      <span className="absolute top-1 right-1 rounded-full bg-black/70 px-1.5 py-[1px] text-[8px] font-mono text-white">
                        {photoIndex + 1}/{selectedLocation.photos.length}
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
                            className="absolute left-1 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-black/60 text-white border border-white/40 flex items-center justify-center text-[11px] font-bold cursor-pointer"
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
                            className="absolute right-1 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-black/60 text-white border border-white/40 flex items-center justify-center text-[11px] font-bold cursor-pointer"
                          >
                            ›
                          </button>
                        </>
                      )}
                    </div>
                    <p className="text-[9px] text-[#52525b] leading-snug px-0.5 italic">
                      {activePhoto.caption}
                    </p>
                  </div>
                )}

                {/* Blog entry */}
                <div className={`${IPOD_CARD} p-2 space-y-1`}>
                  <div className="flex items-center justify-between gap-2 border-b border-[#e4e4e7] pb-1">
                    <h3 className="text-[11px] font-bold text-[#18181b]">
                      {selectedLocation.blogTitle}
                    </h3>
                    <span className="text-[8px] font-mono text-[#71717a] shrink-0">
                      #{activeIdx + 1}
                    </span>
                  </div>
                  <div className="space-y-1.5 text-[10px] leading-relaxed text-[#27272a]">
                    {selectedLocation.blog.map((paragraph, i) => (
                      <p key={i}>{paragraph}</p>
                    ))}
                  </div>
                </div>
              </div>

              {/* Prev / Next footer */}
              <div
                className="shrink-0 flex items-center justify-between gap-2 px-2 py-1 border-t border-[#a1a1aa]"
                style={{
                  background:
                    "linear-gradient(180deg, #fafafa 0%, #e4e4e7 100%)",
                }}
              >
                <button
                  type="button"
                  onClick={() => cycleLocation(-1)}
                  className={`${IPOD_BTN} px-2 py-0.5 text-[9px] font-semibold`}
                >
                  ← Prev
                </button>
                <span className="text-[8.5px] font-mono text-[#52525b]">
                  {activeIdx + 1} / {TRAVEL_LOCATIONS.length}
                </span>
                <button
                  type="button"
                  onClick={() => cycleLocation(1)}
                  className={`${IPOD_BTN} px-2 py-0.5 text-[9px] font-semibold`}
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }
);

export default IpodTravelLogsView;
