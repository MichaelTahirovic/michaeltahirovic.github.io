"use client";

import { useEffect, useState } from "react";

export const IPOD_FONT_FAMILY =
  '"Helvetica Neue", "Lucida Grande", -apple-system, BlinkMacSystemFont, Arial, sans-serif';

export const IPOD_BTN =
  "rounded-[6px] border border-[#a1a1aa] bg-gradient-to-b from-[#ffffff] via-[#f4f4f5] to-[#dcdce0] text-[#18181b] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_1px_rgba(0,0,0,0.08)] hover:from-[#ffffff] hover:to-[#e4e4e7] active:from-[#d4d4d8] active:to-[#e4e4e7] cursor-pointer transition-colors";

export const IPOD_BTN_DARK =
  "rounded-[6px] border border-[#18181b] bg-gradient-to-b from-[#52525b] via-[#3f3f46] to-[#27272a] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_1px_2px_rgba(0,0,0,0.2)] hover:from-[#63636c] hover:to-[#323238] active:from-[#27272a] active:to-[#3f3f46] cursor-pointer transition-colors";

export const IPOD_CARD =
  "rounded-[8px] border border-[#d4d4d8] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]";

export const IPOD_SECTION_HEADER =
  "bg-gradient-to-b from-[#f4f4f5] to-[#e4e4e7] border-y border-[#d4d4d8] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#52525b]";

export const IPOD_PILL =
  "rounded-full bg-[#f4f4f5] border border-[#d4d4d8] text-[#27272a] px-2 py-0.5 text-[10px] font-medium";

export function IpodBatteryIcon() {
  return (
    <div
      aria-label="Battery full"
      title="Battery 100%"
      className="flex items-center shrink-0"
    >
      <div className="w-[20px] h-[10px] border border-[#3f3f46] bg-white rounded-[1.5px] p-[1px] flex items-center">
        <div
          className="h-full w-full rounded-[0.5px]"
          style={{
            background:
              "linear-gradient(180deg, #a1a1aa 0%, #52525b 48%, #3f3f46 52%, #71717a 100%)",
          }}
        />
      </div>
      <div className="w-[2px] h-[5px] bg-[#3f3f46] rounded-r-[1px]" />
    </div>
  );
}

export function AlbumVinylDisc({
  labelColor,
  isSpinning,
}: {
  labelColor: string;
  isSpinning: boolean;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={`w-[82%] h-[82%] drop-shadow-[0_3px_8px_rgba(0,0,0,0.45)] ${
        isSpinning ? "animate-[spin_7s_linear_infinite]" : ""
      }`}
      aria-hidden="true"
    >
      <circle cx="50" cy="50" r="48" fill="#111317" stroke="#3f3f46" strokeWidth="1.5" />
      <circle cx="50" cy="50" r="42" fill="none" stroke="#27272a" strokeWidth="1" />
      <circle cx="50" cy="50" r="35" fill="none" stroke="#303036" strokeWidth="1" />
      <circle cx="50" cy="50" r="28" fill="none" stroke="#232328" strokeWidth="1" />
      <path
        d="M 50 7 A 43 43 0 0 1 82 22"
        fill="none"
        stroke="#71717a"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.55"
      />
      <path
        d="M 50 93 A 43 43 0 0 1 18 78"
        fill="none"
        stroke="#a1a1aa"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.35"
      />
      <circle cx="50" cy="50" r="18" fill={labelColor} stroke="#18181b" strokeWidth="1" />
      <circle cx="50" cy="50" r="14" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="0.8" />
      <text
        x="50"
        y="46"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="6"
        fontWeight="700"
        letterSpacing="0.8"
      >
        MTOS
      </text>
      <circle cx="50" cy="50" r="3.4" fill="#e4e4e7" stroke="#27272a" strokeWidth="0.8" />
    </svg>
  );
}

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export function IpodSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className = "",
}: {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (next: T) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={`flex w-full rounded-[7px] border border-[#a1a1aa] overflow-hidden shadow-[0_1px_1px_rgba(0,0,0,0.06)] divide-x divide-[#a1a1aa] ${className}`}
    >
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(opt.value)}
            className={`flex-1 min-w-0 px-1.5 py-1.5 text-[10px] font-semibold leading-tight truncate cursor-pointer transition-colors ${
              isActive
                ? "bg-gradient-to-b from-[#52525b] via-[#3f3f46] to-[#27272a] text-white shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)]"
                : "bg-gradient-to-b from-[#ffffff] via-[#f4f4f5] to-[#e4e4e7] text-[#27272a] hover:from-[#fafafa] hover:to-[#d4d4d8]"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function IpodWelcomeSheet({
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
      aria-labelledby="ipod-welcome-title"
      className={`absolute inset-0 z-[9000] flex items-center justify-center p-3 bg-black/45 backdrop-blur-[1.5px] transition-opacity duration-300 ease-in-out ${
        showOverlay ? "opacity-100" : "opacity-0 pointer-events-none"
      }`}
    >
      <div className="w-full max-w-[290px] rounded-[12px] overflow-hidden border border-[#a1a1aa] bg-white shadow-[0_14px_34px_rgba(0,0,0,0.38)]">
        {/* Classic Apple Brushed Header */}
        <div
          className="px-3 py-1.5 border-b border-[#d4d4d8] flex items-center justify-center"
          style={{
            background:
              "linear-gradient(180deg, #fafafa 0%, #ececef 50%, #e1e1e5 51%, #ededf0 100%)",
          }}
        >
          <span className="text-[11px] font-bold text-[#18181b] tracking-tight">
            Michael Tahirovic&apos;s Portfolio
          </span>
        </div>

        <div className="p-3.5 flex flex-col items-center text-center gap-2.5">
          <div className="space-y-1">
            <h2
              id="ipod-welcome-title"
              className="text-[13px] font-bold text-[#18181b] leading-tight"
            >
              Welcome to my website!
            </h2>
            <p className="text-[11px] text-[#52525b] leading-snug">
              This site shows off my personality in a fun way. Would you prefer the more
              professional version?
            </p>
          </div>

          <div className="w-full flex flex-col gap-1.5 pt-0.5">
            <button
              type="button"
              onClick={onChooseMain}
              className={`${IPOD_BTN_DARK} w-full py-1.5 text-[11px] font-semibold`}
            >
              Open Main Site
            </button>
            <button
              type="button"
              onClick={onChooseProfessional}
              className={`${IPOD_BTN} w-full py-1.5 text-[11px] font-semibold`}
            >
              Professional Site
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
