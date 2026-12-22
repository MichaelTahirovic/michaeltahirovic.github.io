export default function DeskLegs() {
  return (
    <>
      <img
        src="/media/desk/leftdesklegs.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        className="absolute top-[1vh] left-[-19vw] h-[92vh] w-auto max-w-none object-contain pointer-events-none select-none"
      />
      <img
        src="/media/desk/rightdesklegs.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        className="absolute top-[1vh] right-[-19vw] h-[92vh] w-auto max-w-none object-contain pointer-events-none select-none"
      />
    </>
  );
}
