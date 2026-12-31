"use client";

import { useDestruction } from "./destructionMode";
import { usePreview3D } from "./preview3D";
import { useRoomLighting } from "./roomLighting";

export default function FalloutPoster() {
  const { open3DPreview } = usePreview3D();
  const { isZoomedOut } = useRoomLighting();
  const { isActive: isDestructionActive } = useDestruction();
  const allowPreview = isZoomedOut && !isDestructionActive;

  const handlePreview = (el: HTMLElement) => {
    if (!allowPreview) return;
    const rect = el.getBoundingClientRect();
    open3DPreview({
      id: "fallout-poster",
      title: "Fallout Poster",
      width: 340,
      height: 513,
      depth: 3,
      edgeColor: "#ece8df",
      soundEffect: "/soundEffects/oxidvideos-page-flip-1-178322.mp3",
      soundStartOffset: 0.65,
      initialRotation: { x: -3, y: 10 },
      originRect: {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
      },
      front: (
        <div className="relative w-full h-full bg-[#111] shadow-[0_24px_55px_rgba(0,0,0,0.55)] overflow-hidden">
          <img
            src="/media/desk/fallout.jpeg"
            alt="Fallout poster"
            draggable={false}
            className="w-full h-full object-cover pointer-events-none select-none"
          />
        </div>
      ),
      back: (
        <div className="relative w-full h-full bg-[#f1ede4] border border-black/10 shadow-[0_24px_55px_rgba(0,0,0,0.55)] overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_22%,rgba(255,255,255,0.55)_0%,rgba(235,229,215,0.28)_62%,rgba(208,200,183,0.4)_100%)]"
          />
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-[2.5cqw] text-center px-[6cqw] py-[5cqw]">
            <div className="text-[8.5cqw] leading-[1.15] font-handwriting font-medium text-[#374151]/85">
              Fallout
            </div>
            <div className="text-[6.2cqw] leading-[1.25] font-handwriting text-[#374151]/85">
              A game set in a post-apocalyptic world with seemingly endless choices to decide the future of the new world. It&apos;s a super cool game I love with so many little details, and a retro-futuristic aesthetic that adds such a unique flavour to the game. It&apos;s one of the games that inspired me to take up game design.
            </div>
            <div className="text-[4.2cqw] leading-tight font-handwriting text-[#374151]/85">
              adamball
            </div>
          </div>
        </div>
      ),
    });
  };

  return (
    <div
      role="button"
      tabIndex={allowPreview ? 0 : -1}
      aria-label="Inspect Fallout poster in 3D"
      onClick={(e) => {
        e.stopPropagation();
        handlePreview(e.currentTarget);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          handlePreview(e.currentTarget);
        }
      }}
      className={`absolute top-[2%] left-[0%] w-[28%] rotate-[1.5deg] origin-[0%_0%] select-none ${
        allowPreview
          ? "pointer-events-auto cursor-pointer transition-transform duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/80"
          : "pointer-events-none"
      }`}
    >
      <img
        src="/media/desk/fallout.jpeg"
        alt="Fallout poster"
        draggable={false}
        decoding="async"
        className="block w-full h-auto object-contain pointer-events-none select-none"
      />
    </div>
  );
}
