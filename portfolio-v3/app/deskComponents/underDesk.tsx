import DeskLegs from "./deskLegs";
import DimensionPc from "./dimensionPc";
import GarbageBin from "./garbageBin";
import MessyCables from "./messyCables";
import RockBandGuitar from "./rockBandGuitar";

export default function UnderDesk({
  isUnderDesk = false,
}: {
  isUnderDesk?: boolean;
}) {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-blue-900 pointer-events-none select-none">
      {/* Back wall texture */}
      <img
        src="/media/desk/blueWall.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        className="absolute inset-x-0 top-0 w-full h-[68vh] opacity-5 object-cover"
      />
      {/* Under-desk ambient wall shadow */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[68vh] bg-gradient-to-b from-black/45 via-black/15 to-transparent"
      />

      {/* Baseboard wall trim */}
      <img
        src="/media/desk/walltrim.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        className="absolute inset-x-0 top-[62vh] w-full h-[6.5vh] object-cover brightness-[0.82] drop-shadow-bottom"
      />

      {/* Carpet floor */}
      <div className="absolute inset-x-0 top-[67.5vh] bottom-0">
        <img
          src="/media/desk/carpet.jpg"
          alt=""
          aria-hidden="true"
          draggable={false}
          className="w-full h-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/10 to-transparent"
        />
      </div>

      {/* Centered under-desk items */}
      <div className="relative w-[min(92vw,120vh)] h-full mx-auto">
        <div className="z-2">
          <MessyCables />
          <DimensionPc />
          <RockBandGuitar />
        </div>
        <DeskLegs />
      </div>

      {/* Interactive physics garbage bin and paper balls */}
      <GarbageBin isActive={isUnderDesk} />

      {/* Wooden desk underside lip */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 z-20 h-[4.5vh] border-b-2 border-black/60 shadow-[0_8px_18px_rgba(0,0,0,0.55)]"
        style={{
          backgroundImage: "url('/media/desk/highResWood.png')",
          backgroundSize: "cover",
          backgroundPosition: "center bottom",
          filter: "brightness(0.72)",
        }}
      />
    </div>
  );
}
