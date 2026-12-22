export default function StarWarsPoster() {
  return (
    <img
      src="/media/desk/starwars.jpg"
      alt=""
      aria-hidden="true"
      draggable={false}
      decoding="async"
      className="absolute top-[6%] left-[-30%] w-[30%] h-auto object-contain -rotate-[1deg] origin-[100%_0%] pointer-events-none select-none"
    />
  );
}
