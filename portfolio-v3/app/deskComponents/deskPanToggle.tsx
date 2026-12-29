"use client";

export default function DeskPanToggle({
  isUnderDesk,
  onToggle,
}: {
  isUnderDesk: boolean;
  onToggle: () => void;
}) {
  if (isUnderDesk) {
    return (
      <button
        type="button"
        onClick={onToggle}
        aria-label="Pan view back up to desk"
        className="fixed top-0 inset-x-0 h-[30px] z-[380] group cursor-pointer focus:outline-none"
      >
        <div className="w-full h-full bg-black/35 backdrop-blur-[3px] border-b border-white/15 flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200">
          <svg
            viewBox="0 0 26 14"
            aria-hidden="true"
            className="w-7 h-3.5 text-white/85 transition-transform duration-200 group-hover:-translate-y-0.5"
          >
            <polygon points="13,2 24,12 2,12" fill="currentColor" />
          </svg>
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label="Pan view beneath desk"
      className="fixed bottom-0 inset-x-0 h-[30px] z-[380] group cursor-pointer focus:outline-none"
    >
      <div className="w-full h-full bg-black/35 backdrop-blur-[3px] border-t border-white/15 flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200">
        <svg
          viewBox="0 0 26 14"
          aria-hidden="true"
          className="w-7 h-3.5 text-white/85 transition-transform duration-200 group-hover:translate-y-0.5"
        >
          <polygon points="2,2 24,2 13,12" fill="currentColor" />
        </svg>
      </div>
    </button>
  );
}
