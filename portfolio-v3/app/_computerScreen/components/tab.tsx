"use client";

import React from "react";

interface TabProps {
  tabName: string;
  title?: string;
  icon?: string;
  isRoundIcon?: boolean;
  noPadding?: boolean;
  allowOverflow?: boolean;
  activeZ: Record<string, number>;
  openTabs: Record<string, boolean>;
  isMinimized?: boolean;
  isMaximized?: boolean;
  bringToFront: (id: string) => void;
  minimizeTab: (id: string, e?: React.MouseEvent) => void;
  toggleMaximizeTab: (id: string, e?: React.MouseEvent) => void;
  closeTab: (id: string, e?: React.MouseEvent) => void;
  children?: React.ReactNode;
}

export default function Tab({
  tabName,
  title,
  icon = "/media/osScreen/folderIcon.png",
  isRoundIcon = false,
  noPadding = false,
  allowOverflow = false,
  activeZ,
  openTabs,
  isMinimized = false,
  isMaximized = false,
  bringToFront,
  minimizeTab,
  toggleMaximizeTab,
  closeTab,
  children,
}: TabProps) {
  const isVisible = Boolean(openTabs[tabName]) && !isMinimized;

  return (
    <div
      style={{ zIndex: activeZ[tabName] ?? 2 }}
      onMouseDown={() => bringToFront(tabName)}
      className={`relative pointer-events-auto h-full flex-col bg-[#0054e3] p-[3px] pt-0 border border-[#003c74] shadow-[2px_4px_14px_rgba(0,0,0,0.45)] ${
        allowOverflow ? "overflow-visible" : "overflow-hidden"
      } ${
        isMaximized ? "rounded-none" : "rounded-t-[8px] rounded-b-[2px]"
      } ${isVisible ? "flex" : "hidden"}`}
    >
      {/* Glossy Windows XP Luna Blue Title Bar */}
      <div
        onDoubleClick={(e) => toggleMaximizeTab(tabName, e)}
        className={`flex items-center justify-between gap-2 h-[30px] px-1.5 select-none ${
          isMaximized ? "rounded-none cursor-default" : "rounded-t-[6px] cursor-move"
        }`}
        style={{
          background:
            "linear-gradient(180deg, #3c8cf8 0%, #0058ee 12%, #0055e5 55%, #0046c7 88%, #0066ff 100%)",
          boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.45)",
        }}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <img
            src={icon}
            alt=""
            className={`w-4 h-4 object-contain shrink-0 pointer-events-none select-none ${
              isRoundIcon ? "rounded-full bg-white/95 p-[1px]" : "[image-rendering:pixelated]"
            }`}
          />
          <span className="text-[13px] font-bold text-white truncate [text-shadow:1px_1px_1px_#00246b]">
            {title}
          </span>
        </div>

        <div className="flex items-center gap-[3px] shrink-0">
          {/* Minimize */}
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => minimizeTab(tabName, e)}
            aria-label="Minimize"
            className="w-[21px] h-[21px] rounded-[3px] border border-white/90 flex items-end justify-start p-1 hover:brightness-110 active:brightness-90 cursor-pointer"
            style={{
              background:
                "linear-gradient(180deg, #5ea4ff 0%, #2465e0 48%, #1a54cc 52%, #3a81f0 100%)",
              boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.65)",
            }}
          >
            <span className="w-[8px] h-[2px] bg-white block" />
          </button>

          {/* Maximize / Restore */}
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => toggleMaximizeTab(tabName, e)}
            aria-label={isMaximized ? "Restore" : "Maximize"}
            className="w-[21px] h-[21px] rounded-[3px] border border-white/90 flex items-center justify-center hover:brightness-110 active:brightness-90 cursor-pointer"
            style={{
              background:
                "linear-gradient(180deg, #5ea4ff 0%, #2465e0 48%, #1a54cc 52%, #3a81f0 100%)",
              boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.65)",
            }}
          >
            {isMaximized ? (
              <span className="relative w-[11px] h-[10px] block">
                <span className="absolute top-0 right-0 w-[8px] h-[7px] border border-white border-t-[2px] block" />
                <span className="absolute bottom-0 left-0 w-[8px] h-[7px] border border-white border-t-[2px] bg-[#2465e0] block" />
              </span>
            ) : (
              <span className="w-[10px] h-[9px] border border-white border-t-[3px] block" />
            )}
          </button>

          {/* Close */}
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => closeTab(tabName, e)}
            aria-label="Close"
            className="w-[21px] h-[21px] rounded-[3px] border border-white/90 flex items-center justify-center hover:brightness-110 active:brightness-90 cursor-pointer"
            style={{
              background:
                "linear-gradient(180deg, #f38b75 0%, #e14b2e 48%, #c73215 52%, #e6593d 100%)",
              boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.6)",
            }}
          >
            <svg viewBox="0 0 12 12" className="w-3 h-3 pointer-events-none" aria-hidden="true">
              <path
                d="M2.5 2.5L9.5 9.5M9.5 2.5L2.5 9.5"
                stroke="#ffffff"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Classic XP Menu Bar */}
      <div className="bg-[#ece9d8] text-[11px] text-black border-b border-[#d6d2c2] px-2 py-0.5 flex items-center gap-3 select-none">
        <span>File</span>
        <span>Edit</span>
        <span>View</span>
        <span>Favorites</span>
        <span>Tools</span>
        <span>Help</span>
      </div>

      {/* Window Content */}
      <div
        className={
          noPadding
            ? `relative flex-1 flex flex-col min-h-0 ${
                allowOverflow ? "overflow-visible" : "overflow-hidden"
              } bg-[#ece9d8] border-t border-white`
            : "flex-1 p-3 overflow-auto bg-[#ece9d8] border-t border-white scrollbar-retro"
        }
      >
        {children}
      </div>
    </div>
  );
}
