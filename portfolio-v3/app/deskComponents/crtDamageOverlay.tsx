"use client";

export default function CrtDamageOverlay({ stage }: { stage: 0 | 1 | 2 }) {
  if (stage === 0) return null;

  if (stage === 1) {
    return (
      <svg
        viewBox="0 0 1000 760"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 z-[10002] w-full h-full"
      >
        <defs>
          <radialGradient id="crt-crack-bruise" cx="58%" cy="42%" r="22%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.42)" />
            <stop offset="30%" stopColor="rgba(210,235,255,0.16)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </radialGradient>
        </defs>

        {/* Subtle bruised impact refraction haze */}
        <circle cx="580" cy="319" r="190" fill="url(#crt-crack-bruise)" />

        {/* Subtle RGB phosphor glitch flecks right near impact */}
        <g opacity="0.55">
          <rect x="556" y="298" width="24" height="5" fill="#ff2a55" />
          <rect x="572" y="305" width="32" height="4" fill="#22ff88" />
          <rect x="548" y="314" width="28" height="4" fill="#33aaff" />
          <rect x="582" y="328" width="18" height="5" fill="#ff2a55" />
        </g>

        {/* Dark crack shadows */}
        <g
          fill="none"
          stroke="rgba(5, 10, 18, 0.78)"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M580 319 L492 212 L428 148 L345 48 L312 0" strokeWidth="4.2" />
          <path d="M580 319 L548 195 L510 108 L496 0" strokeWidth="3.2" />
          <path d="M580 319 L648 188 L722 102 L820 0" strokeWidth="4.0" />
          <path d="M580 319 L724 252 L836 184 L1000 120" strokeWidth="3.8" />
          <path d="M580 319 L742 346 L882 368 L1000 412" strokeWidth="3.6" />
          <path d="M580 319 L684 446 L776 564 L858 760" strokeWidth="4.2" />
          <path d="M580 319 L576 468 L544 612 L512 760" strokeWidth="3.0" />
          <path d="M580 319 L454 432 L322 528 L164 654 L40 760" strokeWidth="4.0" />
          <path d="M580 319 L408 326 L236 304 L88 262 L0 218" strokeWidth="3.5" />
          <path d="M580 319 L420 264 L264 198 L120 112" strokeWidth="2.6" />
          {/* Secondary branches */}
          <path d="M492 212 L408 228 L346 218" strokeWidth="2.2" />
          <path d="M648 188 L644 96 L622 36" strokeWidth="2.4" />
          <path d="M724 252 L772 308 L848 302" strokeWidth="2.2" />
          <path d="M684 446 L618 498 L576 468" strokeWidth="2.5" />
          <path d="M454 432 L416 534 L468 622" strokeWidth="2.3" />
          <path d="M408 326 L342 406 L252 442" strokeWidth="2.2" />
          {/* Concentric spiderweb rings */}
          <path
            d="M542 276 L592 268 L636 294 L642 346 L608 380 L554 378 L522 342 Z"
            strokeWidth="2.6"
          />
          <path
            d="M498 226 L562 204 L642 216 L702 266 L706 346 L658 418 L578 442 L486 410 L446 326 Z"
            strokeWidth="2.1"
          />
          <path
            d="M428 148 L510 108 L648 102 L772 192 L826 306 L762 468 L648 538 L478 526 L338 408 L314 252 Z"
            strokeWidth="1.6"
          />
        </g>

        {/* Bright white glass refraction highlights */}
        <g
          fill="none"
          stroke="rgba(235, 248, 255, 0.9)"
          strokeLinecap="round"
          strokeLinejoin="round"
          transform="translate(-1.5, -1.5)"
        >
          <path d="M580 319 L492 212 L428 148 L345 48 L312 0" strokeWidth="2.0" />
          <path d="M580 319 L548 195 L510 108 L496 0" strokeWidth="1.6" />
          <path d="M580 319 L648 188 L722 102 L820 0" strokeWidth="2.0" />
          <path d="M580 319 L724 252 L836 184 L1000 120" strokeWidth="1.8" />
          <path d="M580 319 L742 346 L882 368 L1000 412" strokeWidth="1.7" />
          <path d="M580 319 L684 446 L776 564 L858 760" strokeWidth="2.0" />
          <path d="M580 319 L576 468 L544 612 L512 760" strokeWidth="1.5" />
          <path d="M580 319 L454 432 L322 528 L164 654 L40 760" strokeWidth="1.9" />
          <path d="M580 319 L408 326 L236 304 L88 262 L0 218" strokeWidth="1.7" />
          <path d="M580 319 L420 264 L264 198 L120 112" strokeWidth="1.3" />
          <path
            d="M542 276 L592 268 L636 294 L642 346 L608 380 L554 378 L522 342 Z"
            strokeWidth="1.5"
          />
          <path
            d="M498 226 L562 204 L642 216 L702 266 L706 346 L658 418 L578 442 L486 410 L446 326 Z"
            strokeWidth="1.1"
          />
        </g>

        {/* Chipped white impact crater core */}
        <polygon
          points="569,306 589,302 599,319 590,336 570,334 562,320"
          fill="rgba(226, 244, 255, 0.85)"
          stroke="rgba(10, 18, 28, 0.9)"
          strokeWidth="2.5"
        />
        <polygon
          points="574,312 586,310 591,320 584,329 573,327"
          fill="rgba(18, 26, 36, 0.92)"
        />
      </svg>
    );
  }

  // Stage 2: Totally destroyed CRT glass cavity exposing dark interior tube with hidden sticky note
  return (
    <div
      aria-hidden="true"
      style={{ containerType: "inline-size" }}
      className="pointer-events-none select-none absolute inset-0 z-[10002] w-full h-full"
    >
      {/* Back SVG: pitch-black shattered tube interior, shadow mask, and exposed coils/wires */}
      <svg
        viewBox="0 0 1000 760"
        preserveAspectRatio="none"
        className="pointer-events-none select-none absolute inset-0 w-full h-full"
      >
        <defs>
          <radialGradient id="crt-void-depth" cx="50%" cy="46%" r="58%">
            <stop offset="0%" stopColor="#020305" />
            <stop offset="55%" stopColor="#070a0f" />
            <stop offset="100%" stopColor="#121820" />
          </radialGradient>
          <pattern
            id="crt-broken-mask"
            width="10"
            height="10"
            patternUnits="userSpaceOnUse"
          >
            <rect width="10" height="10" fill="none" />
            <circle cx="2" cy="3" r="1.2" fill="rgba(75,85,99,0.22)" />
            <circle cx="7" cy="8" r="1.1" fill="rgba(55,65,81,0.2)" />
          </pattern>
        </defs>

        {/* Pitch-black shattered tube interior */}
        <rect width="1000" height="760" fill="url(#crt-void-depth)" />
        <ellipse
          cx="500"
          cy="370"
          rx="410"
          ry="290"
          fill="url(#crt-broken-mask)"
        />

        {/* Dim exposed internal shadow mask / bent coils / neck glow */}
        <g opacity="0.45">
          <ellipse
            cx="500"
            cy="365"
            rx="125"
            ry="118"
            fill="#0a0d12"
            stroke="#2f3640"
            strokeWidth="12"
          />
          <ellipse
            cx="500"
            cy="365"
            rx="72"
            ry="68"
            fill="#05070a"
            stroke="#523f2c"
            strokeWidth="16"
          />
          <path
            d="M360 220 C420 290, 460 315, 500 325 M640 240 C585 280, 560 310, 535 332 M380 510 C425 460, 455 430, 488 415"
            fill="none"
            stroke="#3b4252"
            strokeWidth="6"
            strokeLinecap="round"
          />
          {/* Dangling snapped wires inside cavity */}
          <path
            d="M210 140 C260 230, 290 290, 265 405"
            fill="none"
            stroke="#6b2b2b"
            strokeWidth="4"
          />
          <path
            d="M780 90 C735 200, 710 270, 745 365"
            fill="none"
            stroke="#2c5364"
            strokeWidth="3.5"
          />
        </g>
      </svg>

      {/* Hidden sticky note tucked inside the shattered CRT cavity */}
      <div className="absolute left-[1%] top-[43%] w-[38%] aspect-square -rotate-[5deg] pointer-events-none select-none">
        <img
          src="/media/desk/stickynote.png"
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          className="w-full h-full object-contain brightness-[0.86] drop-shadow-[0_8px_16px_rgba(0,0,0,0.9)] pointer-events-none select-none"
        />
        <div className="absolute top-[28%] bottom-[14%] left-[13%] right-[13%] flex items-center justify-center pointer-events-none select-none">
          <span className="font-handwriting text-[4.2cqw] font-bold leading-none tracking-tight text-[#142010]/95 -rotate-[2deg] whitespace-nowrap">
            michaelstemple
          </span>
        </div>
      </div>

      {/* Front SVG: jagged green-tinted glass shards and loose chunks above the sticky note */}
      <svg
        viewBox="0 0 1000 760"
        preserveAspectRatio="none"
        className="pointer-events-none select-none absolute inset-0 w-full h-full"
      >
        <defs>
          <linearGradient id="crt-glass-shard" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(186, 224, 212, 0.68)" />
            <stop offset="45%" stopColor="rgba(96, 134, 128, 0.42)" />
            <stop offset="100%" stopColor="rgba(28, 48, 46, 0.82)" />
          </linearGradient>
          <linearGradient id="crt-glass-edge" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(232, 255, 248, 0.95)" />
            <stop offset="100%" stopColor="rgba(148, 204, 192, 0.75)" />
          </linearGradient>
        </defs>

        {/* Deep jagged green-tinted glass shards sticking out from all 4 edges */}
        <g stroke="url(#crt-glass-edge)" strokeWidth="2.8" strokeLinejoin="bevel">
          {/* Top-left shards */}
          <polygon points="0,0 265,0 198,92 142,68 96,178 44,158 0,248" fill="url(#crt-glass-shard)" />
          <polygon points="265,0 412,0 328,74 282,42 198,92" fill="url(#crt-glass-shard)" />
          {/* Top-right shards */}
          <polygon points="628,0 1000,0 1000,264 892,192 848,118 756,144 708,58" fill="url(#crt-glass-shard)" />
          <polygon points="484,0 628,0 598,48 532,26" fill="url(#crt-glass-shard)" />
          {/* Left-edge shard */}
          <polygon points="0,248 44,296 108,334 52,418 0,486" fill="url(#crt-glass-shard)" />
          {/* Right-edge shards */}
          <polygon points="1000,264 934,344 888,392 946,456 1000,536" fill="url(#crt-glass-shard)" />
          {/* Bottom-left shards */}
          <polygon points="0,486 78,528 148,618 228,602 276,698 356,760 0,760" fill="url(#crt-glass-shard)" />
          {/* Bottom-right shards */}
          <polygon points="1000,536 912,568 836,646 764,612 698,708 612,760 1000,760" fill="url(#crt-glass-shard)" />
          {/* Bottom center jagged ridge */}
          <polygon points="356,760 442,692 508,732 574,678 612,760" fill="url(#crt-glass-shard)" />
        </g>

        {/* Extra fracture lines on remaining glass corners */}
        <g fill="none" stroke="rgba(220,255,244,0.75)" strokeWidth="2">
          <path d="M96 178 L34 102 M198 92 L120 0 M756 144 L860 42 M892 192 L1000 118" />
          <path d="M148 618 L72 760 M836 646 L928 760 M698 708 L792 678" />
        </g>

        {/* Small scattered loose glass chunks resting along bottom bezel */}
        <g fill="rgba(186, 232, 222, 0.72)" stroke="rgba(255,255,255,0.85)" strokeWidth="1.2">
          <polygon points="282,732 308,722 318,742 292,748" />
          <polygon points="384,740 408,728 418,746 392,752" />
          <polygon points="482,738 504,728 512,746 490,750" />
          <polygon points="628,738 656,724 666,746 636,752" />
          <polygon points="712,730 738,718 746,740 718,746" />
        </g>
      </svg>
    </div>
  );
}
