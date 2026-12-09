"use client";

export interface AppIconSizeProps {
  cellWidth?: number;
  iconSize?: number;
  fontSize?: number;
  padding?: number;
  gap?: number;
  variant?: "icon" | "preview";
  multilineLabel?: boolean;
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
  variant = "icon",
  multilineLabel = false,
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
      {variant === "preview" ? (
        <div
          style={{ width: `${iconSize}px`, height: `${iconSize}px` }}
          className="bg-white p-[3px] border border-[#cbd5e1] shadow-[0_1px_4px_rgba(0,0,0,0.22)] rounded-[2px] flex items-center justify-center overflow-hidden shrink-0 pointer-events-none select-none"
        >
          <img
            src={source}
            alt={appName}
            draggable={false}
            className="w-full h-full object-cover pointer-events-none select-none"
          />
        </div>
      ) : (
        <img
          src={source}
          alt={appName}
          draggable={false}
          style={{ width: `${iconSize}px`, height: `${iconSize}px` }}
          className="[image-rendering:pixelated] shrink-0 object-contain pointer-events-none select-none"
        />
      )}
      <h2
        style={{ fontSize: `${fontSize}px` }}
        className={`w-full text-center text-black select-none leading-tight ${
          multilineLabel || variant === "preview" ? "line-clamp-2 break-words" : "truncate"
        }`}
      >
        {appName}
      </h2>
    </button>
  );
}