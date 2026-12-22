export default function DeskKeyboard() {
  return (
    <>
      <img
        src="/media/desk/keyboard.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        className="absolute top-[calc(50%+min(18vw,23.5vh))] left-[42%] -translate-x-1/2 rotate-1 w-[70%] h-auto object-contain"
      />
      <img
        src="/media/desk/lefthand.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        className="absolute top-[calc(53%+min(22vw,28.5vh))] left-[4%] w-[25%] h-auto object-contain"
      />
    </>
  );
}
