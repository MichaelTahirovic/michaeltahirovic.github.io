export default function DeskSpeakers() {
  return (
    <>
      <img
        src="/media/desk/leftspeaker.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        className="absolute top-[calc(50%+min(17vw,22vh))] -translate-y-full left-[9%] w-[13.5%] h-auto object-contain"
      />
      <img
        src="/media/desk/rightspeaker.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        className="absolute top-[calc(50%+min(17vw,22vh))] -translate-y-full left-[76%] w-[13.2%] h-auto object-contain"
      />
    </>
  );
}
