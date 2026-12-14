"use client";

import { useEffect, useState } from "react";

/**
 * First-visit session prompt displayed after boot and before the default desktop tabs/music launch.
 */
export default function WelcomePopup({
  isFadingOut,
  onChooseMain,
  onChooseProfessional,
}: {
  isFadingOut: boolean;
  onChooseMain: () => void;
  onChooseProfessional: () => void;
}) {
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => setEntered(true));
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const showOverlay = entered && !isFadingOut;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-popup-title"
      onMouseDown={(e) => e.stopPropagation()}
      className={`absolute inset-0 z-[9000] flex items-center justify-center p-2.5 sm:p-4 bg-zinc-900/45 backdrop-blur-[1.5px] transition-opacity duration-400 ease-in-out ${
        showOverlay ? "opacity-100" : "opacity-0 pointer-events-none"
      }`}
    >
      <div className="flex flex-row items-center justify-center gap-2.5 sm:gap-5 max-w-xl w-full">
        <div className="welcome-bubble-pop relative flex-1 min-w-0 bg-[#ffffe1] text-black border-2 border-[#003c74] px-3 py-3 sm:px-5 sm:py-4 shadow-[0_12px_28px_rgba(0,0,0,0.38)] text-center">
          <span
            aria-hidden="true"
            className="absolute -right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rotate-45 bg-[#ffffe1] border-t-2 border-r-2 border-[#003c74]"
          />

          <h2 id="welcome-popup-title" className="text-sm sm:text-lg font-bold text-[#003c74]">
            Welcome to my website!
          </h2>
          <p className="mt-1 sm:mt-1.5 text-[11px] sm:text-sm text-zinc-800 leading-relaxed">
            This website was made to show off my personality in a fun way. Would you prefer the more
            professional version?
          </p>

          <div className="mt-3 sm:mt-4 flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={onChooseMain}
              className="cursor-pointer win98-bevel bg-[#0054e3] hover:bg-[#1967ee] text-white font-bold text-[11px] sm:text-sm px-3 sm:px-4 py-1 sm:py-1.5 min-w-[104px] sm:min-w-[130px]"
            >
              Main Site
            </button>
            <button
              type="button"
              onClick={onChooseProfessional}
              className="cursor-pointer win98-bevel bg-[#ece9d8] hover:bg-white text-black font-bold text-[11px] sm:text-sm px-3 sm:px-4 py-1 sm:py-1.5 min-w-[104px] sm:min-w-[130px]"
            >
              Professional Site
            </button>
          </div>
        </div>

        <div className="relative shrink-0">
          <img
            src="/media/michaelfacetmp.png"
            alt="Michael Tahirovic"
            draggable={false}
            className="welcome-face-pop h-20 sm:h-40 w-auto object-contain select-none pointer-events-none drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)]"
          />
        </div>
      </div>
    </div>
  );
}
