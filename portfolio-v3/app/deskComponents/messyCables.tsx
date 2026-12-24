"use client";

import { useCutoutSrc } from "./cutoutImage";
import { useDestruction } from "./destructionMode";

interface CableSpec {
  d: string;
  width: number;
  base: string;
  highlight: string;
}

const UNDER_DESK_CABLES: CableSpec[] = [
  // Seamless extensions from the left top bundle (x = 207..269, y = 0) up behind the desk lip
  {
    d: "M 214 6 C 206 -55, 212 -125, 198 -195",
    width: 8.5,
    base: "#121214",
    highlight: "#2c2c31",
  },
  {
    d: "M 226 6 C 228 -60, 218 -130, 224 -195",
    width: 6.5,
    base: "#1a1a1d",
    highlight: "#333338",
  },
  {
    d: "M 239 6 C 242 -58, 250 -122, 246 -195",
    width: 9.5,
    base: "#101012",
    highlight: "#2e2e33",
  },
  {
    d: "M 253 6 C 264 -52, 256 -125, 272 -195",
    width: 6.5,
    base: "#18181b",
    highlight: "#323237",
  },
  {
    d: "M 264 6 C 278 -48, 294 -120, 312 -195",
    width: 7.5,
    base: "#141416",
    highlight: "#2d2d32",
  },

  // Seamless extensions from the right top cables (x = 446, y = 0 and x = 470, y = 18)
  {
    d: "M 444 6 C 455 -52, 476 -118, 495 -195",
    width: 10.5,
    base: "#151518",
    highlight: "#323238",
  },
  {
    d: "M 468 24 C 482 -35, 508 -110, 540 -195",
    width: 11,
    base: "#534740",
    highlight: "#7a6b62",
  },

  // Seamless extension from left-edge cutoff (x = 0, y = 419)
  {
    d: "M 6 416 C -42 436, -85 456, -150 472",
    width: 11,
    base: "#111113",
    highlight: "#2b2b30",
  },

  // Scattered additional cables underneath the desk
  {
    d: "M 90 -195 C 68 -45, 95 120, 210 225",
    width: 5.5,
    base: "#161619",
    highlight: "#2f2f35",
  },
  {
    d: "M 355 -195 C 375 -85, 475 -65, 510 -195",
    width: 4.5,
    base: "#151518",
    highlight: "#2e2e34",
  },
  {
    d: "M 520 -195 C 510 20, 575 265, 685 268 S 780 235, 830 215",
    width: 5.5,
    base: "#2b4560",
    highlight: "#466c91",
  },
  {
    d: "M 585 -195 C 595 -40, 650 115, 795 118",
    width: 8.5,
    base: "#6e685f",
    highlight: "#9a9388",
  },
  {
    d: "M 640 -195 C 655 -70, 710 30, 810 45",
    width: 6.5,
    base: "#161619",
    highlight: "#303036",
  },
  {
    d: "M 725 -195 C 735 -90, 760 -15, 805 18",
    width: 5,
    base: "#18181b",
    highlight: "#34343a",
  },
  {
    d: "M 430 355 C 535 425, 665 395, 815 295",
    width: 9,
    base: "#111113",
    highlight: "#2c2c31",
  },
  {
    d: "M 490 330 C 565 345, 615 435, 705 405 S 770 365, 815 350",
    width: 5.5,
    base: "#6a6762",
    highlight: "#938f88",
  },
  {
    d: "M 195 365 C 120 405, 55 375, 15 415 S -55 445, -110 420",
    width: 6.5,
    base: "#141417",
    highlight: "#2e2e34",
  },
  {
    d: "M 940 315 C 975 335, 995 365, 1025 385",
    width: 6,
    base: "#141417",
    highlight: "#2d2d33",
  },
];

const CABLES_CUTOUT_OPTS = { mode: "all-white" as const };
const CABLES_SRCS: Record<0 | 1 | 2, string> = {
  0: "/media/desk/messycables.png",
  1: "/media/desk/Stage%201/stage1messycables.jpeg",
  2: "/media/desk/Stage%202/stage2messycables.jpeg",
};

export default function MessyCables({
  isUnderDesk = false,
}: {
  isUnderDesk?: boolean;
}) {
  const { isActive, isZoomedOut, stages, hitCounts, hitObject } =
    useDestruction();

  const stage = stages.messycables;
  const cutout = useCutoutSrc(
    stage > 0 ? CABLES_SRCS[stage] : null,
    CABLES_CUTOUT_OPTS
  );
  const src = stage > 0 ? cutout ?? CABLES_SRCS[0] : CABLES_SRCS[0];
  const canSmash = isActive && isZoomedOut && isUnderDesk;

  return (
    <div className="absolute top-[30vh] left-[30%] -translate-x-1/2 h-[70vh] aspect-[640/480] pointer-events-none select-none">
      <svg
        viewBox="0 0 640 480"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
      >
        <g>
          {UNDER_DESK_CABLES.map((cable, index) => (
            <g key={index}>
              <path
                d={cable.d}
                fill="none"
                stroke={cable.base}
                strokeWidth={cable.width}
                strokeLinecap="round"
              />
              <path
                d={cable.d}
                fill="none"
                stroke={cable.highlight}
                strokeWidth={cable.width * 0.34}
                strokeLinecap="round"
              />
            </g>
          ))}
        </g>
      </svg>
      <div
        key={hitCounts.messycables}
        className={`relative w-full h-full ${
          canSmash && hitCounts.messycables > 0 ? "destruction-buckle" : ""
        }`}
      >
        <img
          src={src}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          className="relative block w-full h-full object-contain pointer-events-none select-none"
        />
      </div>

      {canSmash && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            hitObject("messycables", e.clientX, e.clientY);
          }}
          aria-label="Smash power bar and cables"
          className="absolute left-[18%] top-[52%] w-[58%] h-[36%] z-[40] bg-transparent border-0 p-0 pointer-events-auto cursor-pointer focus:outline-none"
        />
      )}
    </div>
  );
}
