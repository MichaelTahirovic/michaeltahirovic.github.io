"use client";

export interface AppIconSizeProps {
  cellWidth?: number;
  iconSize?: number;
  fontSize?: number;
  padding?: number;
  gap?: number;
}

export default function AppIcon({
  source,
  appName,
  onAction,
  cellWidth = 100,
  iconSize = 64,
  fontSize = 14,
  padding = 4,
  gap = 2,
}: {
  source: string;
  appName: string;
  onAction?: (data?: string) => void;
} & AppIconSizeProps) {
  const handleClick = () => {
    onAction?.("AppIcon clicked: " + appName);
    console.log("App clicked", appName);
  };
  {/* const handleDoubleClick = () => {
    onAction?.("AppIcon double-clicked:" + appName);
    console.log("App double clicked", appName)
  }; */}
  return (
    <button
      type="button"
      onClick={handleClick}
      //onDoubleClick={handleDoubleClick}
      style={{
        maxWidth: `${cellWidth}px`,
        padding: `${padding}px`,
        gap: `${gap}px`,
      }}
      className="flex flex-col w-full h-full items-center justify-center hover:bg-blue-500/30 hover:cursor-pointer rounded-lg overflow-hidden"
    >
      <img
        src={source}
        alt={appName}
        draggable={false}
        style={{ width: `${iconSize}px`, height: `${iconSize}px` }}
        className="[image-rendering:pixelated] shrink-0 object-contain pointer-events-none select-none"
      />
      <h2
        style={{ fontSize: `${fontSize}px` }}
        className="w-full text-center text-black select-none leading-tight truncate"
      >
        {appName}
      </h2>
    </button>
  );
}