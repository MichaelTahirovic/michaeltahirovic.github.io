export default function DeskKeyboard() {
  return (
    <>
      <img
        src="/media/desk/keyboard.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        className="absolute top-[calc(50%+min(18vw,23.5vh))] left-[42%] -translate-x-1/2 rotate-1 w-[70%] h-auto object-contain drop-shadow-[0_10px_10px_rgba(0,0,0,0.45)]"
      />
      <img
        src="/media/desk/lefthand.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        className="absolute top-[calc(53%+min(22vw,28.5vh))] left-[4%] w-[25%] h-auto object-contain drop-shadow-[0_12px_12px_rgba(0,0,0,0.45)]"
      />
    </>
  );
}
