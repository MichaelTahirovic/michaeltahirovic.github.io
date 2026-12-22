export default function DeskShelf() {
  return (
    <div
      aria-hidden="true"
      className="absolute top-[22%] left-[54.25%] -translate-x-1/2 w-[44%] pointer-events-none select-none"
    >
      {/* Items on shelf */}
      <img
        src="/media/desk/dune.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        className="absolute bottom-full left-[10%] z-10 w-[21%] h-auto object-contain translate-y-[5%] pointer-events-none select-none"
      />

      {/* Front plank face */}
      <div
        className="relative z-20 w-full h-[min(1.65vw,2.15vh)] rounded-[2px] border-t border-amber-200/25 border-b border-black/50"
        style={{
          backgroundImage: "url('/media/desk/highResWood.png')",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-black/25 rounded-[2px]" />
      </div>

      {/* Perspective underside */}
      <div
        className="relative z-10 w-full h-[min(0.55vw,0.72vh)]"
        style={{
          backgroundImage: "url('/media/desk/highResWood.png')",
          backgroundSize: "cover",
          backgroundPosition: "center bottom",
          clipPath: "polygon(0% 0%, 100% 0%, 96.2% 100%, 1.8% 100%)",
          filter: "brightness(0.55)",
        }}
      />

      {/* Wall brackets */}
      <div className="relative w-full h-[min(1.9vw,2.4vh)]">
        <div className="absolute top-0 left-[11.5%] w-[min(1.1vw,1.1vh)] h-full bg-gradient-to-b from-neutral-700 via-neutral-800 to-neutral-950 rounded-b-[2px] border-x border-b border-white/10" />
        <div className="absolute top-0 right-[12.5%] w-[min(1.1vw,1.1vh)] h-full bg-gradient-to-b from-neutral-700 via-neutral-800 to-neutral-950 rounded-b-[2px] border-x border-b border-white/10" />
      </div>
    </div>
  );
}
