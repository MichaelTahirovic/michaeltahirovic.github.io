"use client";

import { useDestruction } from "./destructionMode";

const SHELF_WOOD_TEXTURES: Record<0 | 1 | 2, string> = {
  0: "/media/desk/highResWood.png",
  1: "/media/desk/Stage%201/stage1desk.jpeg",
  2: "/media/desk/Stage%202/stage2desk.jpeg",
};

export default function DeskShelf() {
  const { isActive, isZoomedOut, stages, hitCounts, hitObject } =
    useDestruction();

  const stage = stages.shelf;
  const canSmash = isActive && isZoomedOut;
  const woodUrl = SHELF_WOOD_TEXTURES[stage];

  return (
    <div className="absolute top-[22%] left-[54.25%] -translate-x-1/2 w-[44%] pointer-events-none select-none">
      <div
        key={hitCounts.shelf}
        className={`relative w-full ${
          canSmash && hitCounts.shelf > 0 ? "destruction-buckle" : ""
        }`}
      >
        {/* Items on shelf (Dune tilts on stage 1, tumbles on stage 2) */}
        <img
          src="/media/desk/dune.png"
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          className={`absolute bottom-full left-[10%] z-10 w-[21%] h-auto object-contain pointer-events-none select-none transition-transform duration-300 ${
            stage === 2
              ? "destruction-book-fall opacity-0"
              : stage === 1
              ? "translate-y-[8%] rotate-[9deg]"
              : "translate-y-[5%]"
          }`}
        />

        {stage < 2 ? (
          <>
            {/* Intact or Stage 1 cracked/sagging plank */}
            <div
              className={`relative z-20 w-full h-[min(1.65vw,2.15vh)] rounded-[2px] border-t border-amber-200/25 border-b border-black/50 transition-transform duration-300 ${
                stage === 1 ? "rotate-[1.6deg] translate-y-[4px]" : ""
              }`}
              style={{
                backgroundImage: `url('${woodUrl}')`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }}
            >
              <div className="absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-black/25 rounded-[2px]" />
              {stage === 1 && (
                <svg
                  viewBox="0 0 200 24"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 w-full h-full"
                >
                  <path
                    d="M98 0 L94 7 L102 12 L96 18 L101 24"
                    fill="none"
                    stroke="#140b05"
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M102 12 L114 9 L124 14 M94 7 L80 11"
                    fill="none"
                    stroke="#1e1108"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </div>

            {/* Perspective underside */}
            <div
              className={`relative z-10 w-full h-[min(0.55vw,0.72vh)] transition-transform duration-300 ${
                stage === 1 ? "rotate-[1.6deg] translate-y-[4px]" : ""
              }`}
              style={{
                backgroundImage: `url('${woodUrl}')`,
                backgroundSize: "cover",
                backgroundPosition: "center bottom",
                clipPath: "polygon(0% 0%, 100% 0%, 96.2% 100%, 1.8% 100%)",
                filter: "brightness(0.55)",
              }}
            />
          </>
        ) : (
          /* Stage 2: Shelf cleanly snapped in half into two jagged hanging halves */
          <div className="relative z-20 w-full h-[min(2.2vw,2.85vh)]">
            {/* Left broken half drooping down-right from left bracket */}
            <div
              className="absolute top-0 left-0 w-[52%] origin-[14%_30%] rotate-[19deg] translate-y-[3px] transition-transform duration-500"
            >
              <div
                className="w-full h-[min(1.65vw,2.15vh)] border-t border-amber-200/20 border-b border-black/70"
                style={{
                  backgroundImage: `url('${woodUrl}')`,
                  backgroundSize: "cover",
                  backgroundPosition: "left center",
                  clipPath:
                    "polygon(0% 0%, 96% 0%, 89% 28%, 100% 52%, 86% 78%, 94% 100%, 0% 100%)",
                }}
              />
              <div
                className="w-full h-[min(0.55vw,0.72vh)]"
                style={{
                  backgroundImage: `url('${woodUrl}')`,
                  backgroundSize: "cover",
                  backgroundPosition: "left bottom",
                  clipPath:
                    "polygon(3% 0%, 94% 0%, 86% 100%, 5% 100%)",
                  filter: "brightness(0.5)",
                }}
              />
            </div>

            {/* Right broken half drooping down-left from right bracket */}
            <div
              className="absolute top-0 right-0 w-[52%] origin-[86%_30%] -rotate-[22deg] translate-y-[4px] transition-transform duration-500"
            >
              <div
                className="w-full h-[min(1.65vw,2.15vh)] border-t border-amber-200/20 border-b border-black/70"
                style={{
                  backgroundImage: `url('${woodUrl}')`,
                  backgroundSize: "cover",
                  backgroundPosition: "right center",
                  clipPath:
                    "polygon(8% 0%, 100% 0%, 100% 100%, 6% 100%, 16% 74%, 0% 48%, 13% 24%)",
                }}
              />
              <div
                className="w-full h-[min(0.55vw,0.72vh)]"
                style={{
                  backgroundImage: `url('${woodUrl}')`,
                  backgroundSize: "cover",
                  backgroundPosition: "right bottom",
                  clipPath:
                    "polygon(6% 0%, 97% 0%, 95% 100%, 14% 100%)",
                  filter: "brightness(0.5)",
                }}
              />
            </div>
          </div>
        )}

        {/* Wall brackets */}
        <div className="relative w-full h-[min(1.9vw,2.4vh)]">
          <div
            className={`absolute top-0 left-[11.5%] w-[min(1.1vw,1.1vh)] h-full bg-gradient-to-b from-neutral-700 via-neutral-800 to-neutral-950 rounded-b-[2px] border-x border-b border-white/10 transition-transform duration-300 ${
              stage === 2 ? "rotate-[6deg]" : ""
            }`}
          />
          <div
            className={`absolute top-0 right-[12.5%] w-[min(1.1vw,1.1vh)] h-full bg-gradient-to-b from-neutral-700 via-neutral-800 to-neutral-950 rounded-b-[2px] border-x border-b border-white/10 transition-transform duration-300 ${
              stage === 2 ? "-rotate-[8deg]" : ""
            }`}
          />
        </div>
      </div>

      {canSmash && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            hitObject("shelf", e.clientX, e.clientY);
          }}
          aria-label="Smash shelf"
          className="absolute -top-[18%] -bottom-[30%] inset-x-0 z-30 bg-transparent border-0 p-0 pointer-events-auto cursor-pointer focus:outline-none"
        />
      )}
    </div>
  );
}
