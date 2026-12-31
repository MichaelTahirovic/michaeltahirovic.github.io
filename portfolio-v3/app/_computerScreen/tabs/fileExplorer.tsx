"use client";

import { useEffect, useRef, useState } from "react";
import AppIcon from "@/app/_computerScreen/components/appIcon";
import { OS_GAMES, STANDARD_OS_GAMES } from "@/app/_computerScreen/tabs/gameEmbed";

export interface FileExplorerFile {
  id: string;
  kind: "file";
  name: string;
  src: string;
  icon?: string;
}

export interface FileExplorerDirectory {
  id: string;
  kind: "directory";
  name: string;
  icon?: string;
  items: readonly FileExplorerEntry[];
}

export interface FileExplorerApp {
  id: string;
  kind: "app";
  name: string;
  icon: string;
  tabId?: string;
  href?: string;
  onOpen?: () => void;
}

export type FileExplorerEntry =
  | FileExplorerFile
  | FileExplorerDirectory
  | FileExplorerApp;

export const RECYCLE_BIN_DIRECTORY: FileExplorerDirectory = {
  id: "recycle-bin",
  kind: "directory",
  name: "Recycle Bin",
  icon: "/media/osScreen/recyclebinicon.png",
  items: [
    {
      id: "concept2",
      kind: "file",
      name: "concept2.png",
      src: "/media/recycleBin/concept2.png",
    },
    {
      id: "finalconceptart",
      kind: "file",
      name: "finalconceptart.png",
      src: "/media/recycleBin/finalconceptart.png",
    },
    {
      id: "mtosconcepts",
      kind: "file",
      name: "mtosconcepts.jpg",
      src: "/media/recycleBin/mtosconcepts.jpg",
    },
    {
      id: "portfolio-mockup-v3",
      kind: "file",
      name: "portfolioMockupv3.0.png",
      src: "/media/recycleBin/portfolioMockupv3.0.png",
    },
    {
      id: "underconcept",
      kind: "file",
      name: "underconcept.png",
      src: "/media/recycleBin/underconcept.png",
    },
    {
      id: "whiteboardconcepts",
      kind: "file",
      name: "whiteboardconcepts.jpg",
      src: "/media/recycleBin/whiteboardconcepts.jpg",
    },
    {
      id: "homework",
      kind: "directory",
      name: "homework",
      icon: "/media/osScreen/folderIcon.png",
      items: [
        {
          id: "crazydoggystyle",
          kind: "file",
          name: "crazydoggystyle.gif",
          src: "/media/recycleBin/crazydoggystyle.gif",
          icon: "/media/osScreen/unknownfileicon.png",
        },
        {
          id: "myhonestreaction",
          kind: "file",
          name: "myhonestreaction.gif",
          src: "/media/recycleBin/myhonestreaction.gif",
          icon: "/media/recycleBin/myhonestreaction-preview.png",
        },
      ],
    },
  ],
};

export const getGamesDirectory = (
  adamModeEnabled = false
): FileExplorerDirectory => ({
  id: "games",
  kind: "directory",
  name: "Games",
  icon: "/media/osScreen/folderIcon.png",
  items: (adamModeEnabled ? OS_GAMES : STANDARD_OS_GAMES).map((game) => ({
    id: game.id,
    kind: "app",
    name: game.title,
    icon: game.icon,
    tabId: game.tabId,
  })),
});

export const GAMES_DIRECTORY: FileExplorerDirectory = getGamesDirectory(false);

export interface FileExplorerNavCommand {
  pathIds: string[];
  previewFileId?: string | null;
  nonce: number;
}

export const resolveDirectoryPath = (
  root: FileExplorerDirectory,
  pathIds: readonly string[]
): FileExplorerDirectory[] => {
  const stack: FileExplorerDirectory[] = [root];
  let current = root;

  for (const id of pathIds) {
    const next = current.items.find(
      (item): item is FileExplorerDirectory =>
        item.kind === "directory" && item.id === id
    );
    if (!next) break;
    stack.push(next);
    current = next;
  }

  return stack;
};

interface FileExplorerProps {
  root: FileExplorerDirectory;
  isOpen?: boolean;
  externalNav?: FileExplorerNavCommand | null;
  onOpenTab?: (tabId: string) => void;
  onNavigate?: (href: string) => void;
  onExpandPreview?: (file: FileExplorerFile) => void;
}

const TOOLBAR_BTN =
  "px-2 py-0.5 text-[11px] font-bold bg-[#d4d0c8] text-[#111827] border-2 border-t-white border-l-white border-r-[#808080] border-b-[#808080] hover:bg-[#dedad2] active:border-t-[#808080] active:border-l-[#808080] active:border-r-white active:border-b-white disabled:opacity-45 disabled:pointer-events-none cursor-pointer shrink-0";

export default function FileExplorer({
  root,
  isOpen = true,
  externalNav = null,
  onOpenTab,
  onNavigate,
  onExpandPreview,
}: FileExplorerProps) {
  const [pathStack, setPathStack] = useState<FileExplorerDirectory[]>([root]);
  const [previewFile, setPreviewFile] = useState<FileExplorerFile | null>(null);
  const lastHandledNonceRef = useRef<number | null>(null);

  useEffect(() => {
    setPathStack([root]);
    setPreviewFile(null);
  }, [root]);

  useEffect(() => {
    if (!isOpen) {
      setPathStack([root]);
      setPreviewFile(null);
    }
  }, [isOpen, root]);

  useEffect(() => {
    if (!externalNav || externalNav.nonce === lastHandledNonceRef.current) return;
    lastHandledNonceRef.current = externalNav.nonce;

    const nextStack = resolveDirectoryPath(root, externalNav.pathIds);
    setPathStack(nextStack);

    if (externalNav.previewFileId) {
      const targetDir = nextStack[nextStack.length - 1] ?? root;
      const fileEntry = targetDir.items.find(
        (item): item is FileExplorerFile =>
          item.kind === "file" && item.id === externalNav.previewFileId
      );
      setPreviewFile(fileEntry ?? null);
    } else {
      setPreviewFile(null);
    }
  }, [externalNav, root]);

  useEffect(() => {
    if (!previewFile) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPreviewFile(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previewFile]);

  const currentDir = pathStack[pathStack.length - 1] ?? root;
  const canGoBack = pathStack.length > 1;

  const goUp = () => {
    setPreviewFile(null);
    setPathStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  };

  const navigateToBreadcrumb = (index: number) => {
    setPreviewFile(null);
    setPathStack((prev) => prev.slice(0, index + 1));
  };

  const openDirectory = (dir: FileExplorerDirectory) => {
    setPreviewFile(null);
    setPathStack((prev) => [...prev, dir]);
  };

  const handleOpenApp = (app: FileExplorerApp) => {
    if (app.onOpen) {
      app.onOpen();
    } else if (app.tabId) {
      onOpenTab?.(app.tabId);
    } else if (app.href) {
      onNavigate?.(app.href);
    }
  };

  const handleExpandPreview = () => {
    if (!previewFile || !onExpandPreview) return;
    onExpandPreview(previewFile);
    setPreviewFile(null);
  };

  const itemCount = currentDir.items.length;

  return (
    <div className="relative flex flex-col h-full w-full bg-[#ece9d8] text-[#111827] select-none overflow-hidden text-[12px]">
      {/* Classic WinXP Explorer Navigation & Address Toolbar */}
      <div
        onMouseDown={(e) => e.stopPropagation()}
        className="bg-[#ece9d8] border-b border-[#aca899] px-2 py-1.5 flex items-center gap-1.5 shrink-0"
      >
        <button
          type="button"
          disabled={!canGoBack}
          onClick={goUp}
          title="Back"
          className={TOOLBAR_BTN}
        >
          ← Back
        </button>

        <button
          type="button"
          disabled={!canGoBack}
          onClick={goUp}
          title="Up one folder"
          className={TOOLBAR_BTN}
        >
          ↑ Up
        </button>

        {/* Recessed Address / Breadcrumb Bar */}
        <div className="flex-1 min-w-0 bg-white border-2 border-t-[#808080] border-l-[#808080] border-r-white border-b-white px-2 py-0.5 flex items-center gap-1 overflow-x-auto scrollbar-dock">
          {pathStack.map((segment, index) => {
            const isLast = index === pathStack.length - 1;
            return (
              <div key={`${segment.id}-${index}`} className="flex items-center gap-1 shrink-0">
                {index > 0 && (
                  <span className="text-[#6b7280] font-mono text-[10px]" aria-hidden="true">
                    &gt;
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => navigateToBreadcrumb(index)}
                  disabled={isLast}
                  className={`px-1 py-[1px] text-[11px] rounded-[2px] flex items-center gap-1 ${
                    isLast
                      ? "font-bold text-[#111827] cursor-default"
                      : "text-[#0033cc] hover:underline hover:bg-[#eef3ff] cursor-pointer"
                  }`}
                >
                  {segment.icon && (
                    <img
                      src={segment.icon}
                      alt=""
                      className="w-3.5 h-3.5 object-contain [image-rendering:pixelated] pointer-events-none"
                    />
                  )}
                  <span>{segment.name}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Directory AppIcon Grid */}
      <div
        onMouseDown={(e) => e.stopPropagation()}
        className="flex-1 min-h-0 overflow-y-auto bg-white p-4 scrollbar-retro"
      >
        {itemCount === 0 ? (
          <div className="h-full flex items-center justify-center text-[12px] text-[#6b7280] font-mono">
            This folder is empty.
          </div>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(98px,1fr))] gap-3 content-start items-start">
            {currentDir.items.map((entry) => {
              if (entry.kind === "file") {
                return (
                  <div key={entry.id} className="flex items-start justify-center">
                    <AppIcon
                      variant={entry.icon ? "icon" : "preview"}
                      multilineLabel
                      source={entry.icon ?? entry.src}
                      appName={entry.name}
                      cellWidth={104}
                      iconSize={64}
                      fontSize={11}
                      padding={6}
                      gap={4}
                      onAction={() => setPreviewFile(entry)}
                    />
                  </div>
                );
              }

              if (entry.kind === "directory") {
                return (
                  <div key={entry.id} className="flex items-start justify-center">
                    <AppIcon
                      variant="icon"
                      multilineLabel
                      source={entry.icon ?? "/media/osScreen/folderIcon.png"}
                      appName={entry.name}
                      cellWidth={104}
                      iconSize={64}
                      fontSize={11}
                      padding={6}
                      gap={4}
                      onAction={() => openDirectory(entry)}
                    />
                  </div>
                );
              }

              return (
                <div key={entry.id} className="flex items-start justify-center">
                  <AppIcon
                    variant="icon"
                    multilineLabel
                    source={entry.icon}
                    appName={entry.name}
                    cellWidth={104}
                    iconSize={64}
                    fontSize={11}
                    padding={6}
                    gap={4}
                    onAction={() => handleOpenApp(entry)}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Explorer Status Bar */}
      <div className="bg-[#ece9d8] border-t border-[#aca899] px-2.5 py-1 flex items-center justify-between gap-2 text-[10px] font-mono text-[#374151] shrink-0">
        <span>
          {itemCount} {itemCount === 1 ? "item" : "items"}
        </span>
        <span className="truncate">
          {pathStack.map((seg) => seg.name).join(" / ")}
        </span>
      </div>

      {/* Full-Size File Preview Overlay */}
      {previewFile && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => setPreviewFile(null)}
          className="absolute inset-0 z-20 bg-black/55 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-full w-[min(92%,460px)] bg-[#d4d0c8] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] shadow-[4px_6px_18px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden"
          >
            <div className="bg-[#1e3a8a] text-white px-2.5 py-1 flex items-center justify-between gap-2 shrink-0">
              <span className="text-[11px] font-bold truncate">
                {previewFile.name}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                {onExpandPreview && (
                  <button
                    type="button"
                    onClick={handleExpandPreview}
                    className="px-2 py-0.5 text-[10px] font-bold bg-[#d4d0c8] text-[#111827] border-2 border-t-white border-l-white border-r-[#808080] border-b-[#808080] hover:bg-[#dedad2] cursor-pointer shrink-0"
                  >
                    Expand
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewFile(null)}
                  className="px-2 py-0.5 text-[10px] font-bold bg-[#d4d0c8] text-[#111827] border-2 border-t-white border-l-white border-r-[#808080] border-b-[#808080] hover:bg-[#dedad2] cursor-pointer shrink-0"
                >
                  Close
                </button>
              </div>
            </div>
            <div
              onClick={onExpandPreview ? handleExpandPreview : undefined}
              title={onExpandPreview ? "Click to expand" : undefined}
              className={`p-3 bg-[#111827] flex items-center justify-center min-h-[160px] max-h-[320px] overflow-hidden ${
                onExpandPreview ? "cursor-pointer" : ""
              }`}
            >
              <img
                src={previewFile.src}
                alt={previewFile.name}
                className="max-w-full max-h-[280px] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
