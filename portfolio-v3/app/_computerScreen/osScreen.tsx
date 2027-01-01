"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Tab from "./components/tab";
import BootScreen from "./components/bootScreen";
import WelcomePopup from "./components/welcomePopup";
import MichaelAi from "./components/michaelAi";
import ScamPopups from "./components/scamPopups";
import TreeSquirrelEasterEgg from "./components/treeSquirrelEasterEgg";
import TvSnow, { type TvSnowPhase } from "./components/tvSnow";
import {
  TempleBootScreen,
  TempleCursor,
  TempleOsScreen,
} from "./templeOs";
import Dock, { type DockTabItem } from "./dock";
import AppIcon from "./components/appIcon";
import ReactGridLayout, { getCompactor, setTransform, type Layout } from "react-grid-layout";
import { gridBounds, minMaxSize, type LayoutConstraint, type LayoutItem } from "react-grid-layout/core";
import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";
import AboutMePage from "@/app/_computerScreen/tabs/aboutMe";
import ProjectsPage from "@/app/_computerScreen/tabs/projects";
import EmploymentPage from "@/app/_computerScreen/tabs/employment";
import EducationPage from "@/app/_computerScreen/tabs/education";
import ConsolePage from "@/app/_computerScreen/tabs/console";
import RecordPlayerPage, {
  DEFAULT_HIDDEN_TRACKS,
  type Track,
} from "@/app/_computerScreen/tabs/recordPlayer";
import NotesPage from "@/app/_computerScreen/tabs/notes";
import ReviewsPage from "@/app/_computerScreen/tabs/reviews";
import MichaelAiChat from "@/app/_computerScreen/tabs/michaelAiChat";
import TravelLogsPage from "@/app/_computerScreen/tabs/travelLogs";
import FileExplorer, {
  getGamesDirectory,
  RECYCLE_BIN_DIRECTORY,
  type FileExplorerFile,
  type FileExplorerNavCommand,
} from "@/app/_computerScreen/tabs/fileExplorer";
import GameEmbed, { OS_GAMES } from "@/app/_computerScreen/tabs/gameEmbed";
import SocialEmbed, { type SocialPlatform } from "@/app/_computerScreen/tabs/socialEmbed";
import { apiUrl } from "@/app/_computerScreen/utils/apiBase";
import {
  unlockHiddenMusic,
  useHiddenMusicUnlocked,
} from "@/app/_computerScreen/utils/hiddenMusicStore";
import {
  triggerMichaelAiEvent,
  type MichaelAiEventName,
} from "@/app/_computerScreen/utils/michaelAiStore";
import {
  playRetroUiSound,
  preloadRetroUiSound,
  stopRetroSpeakerImmediately,
} from "@/app/_computerScreen/utils/retroSpeakerAudio";

// 1. Icon Grid Compactor: strict layout, no overlap, snaps back on collision
const iconCompactor = getCompactor(null, false, true);

// 2. Tab Grid Compactor: fluid, allows free overlap, tabs don't push each other
const tabCompactor = getCompactor(null, true, false);

const APP_IDS = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l"] as const;
type AppId = (typeof APP_IDS)[number];

type AppIconZone =
  | "top-left"
  | "top-center"
  | "top-right"
  | "middle-left"
  | "center"
  | "middle-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

type AppIconPlacement =
  | AppIconZone
  | {
      zone: AppIconZone;
      colOffset?: number;
      rowOffset?: number;
    };

/**
 * Rough placement map for desktop app icons (`a`–`j`).
 * Valid zones:
 *   "top-left"    | "top-center"    | "top-right"
 *   "middle-left" | "center"        | "middle-right"
 *   "bottom-left" | "bottom-center" | "bottom-right"
 *
 * You can also offset from a zone, e.g.:
 *   { zone: "top-right", colOffset: -1, rowOffset: 1 }
 */
const APP_ICON_POSITIONS: Record<AppId, AppIconPlacement> = {
  a: "top-left",     // About Me
  b: "top-left",     // Projects
  c: "top-left",     // Employment
  d: "top-left",     // Education
  e: "bottom-right",     // Professional
  f: "bottom-left",     // Console
  g: "top-right",     // Record Player
  h: "top-left",     // Notes
  i: "bottom-right", // Recycle Bin
  j: "top-left",     // Reviews
  k: "top-right",    // Games
  l: "top-right",    // Travel Logs
};
const FLUID_STEP = 20;
const ROW_PITCH = FLUID_STEP + 10;
const REFERENCE_COLS = 72;
const REFERENCE_HEIGHT_ROWS = 20;
const DEFAULT_TAB_HEIGHT_RATIO = 0.78;
const DEFAULT_TAB_TOP_RATIO = 0.06;
const COMPUTER_CLICK_SFX_SRC = "/soundEffects/finntastico-old-computer-click-152513.mp3";
const WELCOME_SESSION_KEY = "mtos_welcome_seen_v1";
const IS_DEV = process.env.NODE_ENV === "development";

type WelcomeStage = "pending" | "showing" | "fading-out" | "done";

interface IconTier {
  cellWidth: number;
  rowHeight: number;
  margin: number;
  iconSize: number;
  fontSize: number;
  padding: number;
  gap: number;
  minWidth: number;
  minHeight: number;
}

interface IconGridMetrics {
  cols: number;
  maxRows: number;
  cellWidth: number;
  rowHeight: number;
  margin: number;
  iconSize: number;
  fontSize: number;
  padding: number;
  gap: number;
}

const ICON_TIERS: readonly IconTier[] = [
  // Normal (desktop)
  {
    cellWidth: 100,
    rowHeight: 100,
    margin: 10,
    iconSize: 64,
    fontSize: 14,
    padding: 4,
    gap: 2,
    minWidth: 640,
    minHeight: 450,
  },
  // Compact (small desktop / tablet / mobile portrait)
  {
    cellWidth: 84,
    rowHeight: 84,
    margin: 8,
    iconSize: 48,
    fontSize: 12,
    padding: 3,
    gap: 2,
    minWidth: 340,
    minHeight: 280,
  },
  // Small (short screen / zoomed-out small laptop)
  {
    cellWidth: 68,
    rowHeight: 68,
    margin: 6,
    iconSize: 36,
    fontSize: 11,
    padding: 2,
    gap: 1,
    minWidth: 260,
    minHeight: 170,
  },
  // Extra Small (very small screen / zoomed-out mobile)
  {
    cellWidth: 54,
    rowHeight: 54,
    margin: 4,
    iconSize: 26,
    fontSize: 9,
    padding: 2,
    gap: 1,
    minWidth: 0,
    minHeight: 0,
  },
];

const computeIconGridMetrics = (
  containerWidth: number,
  containerHeight: number,
  appCount: number
): IconGridMetrics => {
  const defaultTier = ICON_TIERS[0];

  if (containerWidth <= 0 || containerHeight <= 0) {
    const safeWidth = Math.max(containerWidth, defaultTier.cellWidth + defaultTier.margin * 2);
    const cols = Math.max(
      1,
      Math.floor((safeWidth - defaultTier.margin) / (defaultTier.cellWidth + defaultTier.margin))
    );
    return {
      cols,
      maxRows: Math.max(appCount, 6),
      cellWidth: defaultTier.cellWidth,
      rowHeight: defaultTier.rowHeight,
      margin: defaultTier.margin,
      iconSize: defaultTier.iconSize,
      fontSize: defaultTier.fontSize,
      padding: defaultTier.padding,
      gap: defaultTier.gap,
    };
  }

  for (const tier of ICON_TIERS) {
    const cols = Math.floor((containerWidth - tier.margin) / (tier.cellWidth + tier.margin));
    const maxRows = Math.floor((containerHeight - tier.margin) / (tier.rowHeight + tier.margin));

    if (
      containerWidth >= tier.minWidth &&
      containerHeight >= tier.minHeight &&
      cols >= 1 &&
      maxRows >= 1 &&
      cols * maxRows >= appCount
    ) {
      return {
        cols,
        maxRows,
        cellWidth: tier.cellWidth,
        rowHeight: tier.rowHeight,
        margin: tier.margin,
        iconSize: tier.iconSize,
        fontSize: tier.fontSize,
        padding: tier.padding,
        gap: tier.gap,
      };
    }
  }

  // Dynamic fallback for ultra-small viewports where even the smallest preset can't fit all apps
  for (let cellSize = 50; cellSize >= 28; cellSize -= 2) {
    const margin = cellSize >= 44 ? 4 : 2;
    const cols = Math.floor((containerWidth - margin) / (cellSize + margin));
    const maxRows = Math.floor((containerHeight - margin) / (cellSize + margin));

    if (cols >= 1 && maxRows >= 1 && cols * maxRows >= appCount) {
      return {
        cols,
        maxRows,
        cellWidth: cellSize,
        rowHeight: cellSize,
        margin,
        iconSize: Math.max(14, Math.round(cellSize * 0.48)),
        fontSize: Math.max(8, Math.round(cellSize * 0.16)),
        padding: 1,
        gap: 1,
      };
    }
  }

  const minCell = 28;
  const minMargin = 2;
  return {
    cols: Math.max(1, Math.floor((containerWidth - minMargin) / (minCell + minMargin))),
    maxRows: Math.max(1, Math.floor((containerHeight - minMargin) / (minCell + minMargin))),
    cellWidth: minCell,
    rowHeight: minCell,
    margin: minMargin,
    iconSize: 14,
    fontSize: 8,
    padding: 1,
    gap: 1,
  };
};

type AxisAlign = "start" | "center" | "end";

const parseAppIconZone = (
  zone: AppIconZone
): { vAlign: AxisAlign; hAlign: AxisAlign; isHorizontalEdge: boolean } => {
  if (zone === "center") {
    return { vAlign: "center", hAlign: "center", isHorizontalEdge: false };
  }
  const [vRaw, hRaw] = zone.split("-") as ["top" | "middle" | "bottom", "left" | "center" | "right"];
  const vAlign: AxisAlign = vRaw === "top" ? "start" : vRaw === "bottom" ? "end" : "center";
  const hAlign: AxisAlign = hRaw === "left" ? "start" : hRaw === "right" ? "end" : "center";
  const isHorizontalEdge = zone === "top-center" || zone === "bottom-center";
  return { vAlign, hAlign, isHorizontalEdge };
};

const buildAxisOrder = (anchor: number, align: AxisAlign, size: number): number[] => {
  const clamped = Math.min(Math.max(0, anchor), size - 1);
  const order: number[] = [];

  if (align === "start") {
    for (let i = clamped; i < size; i++) order.push(i);
    for (let i = clamped - 1; i >= 0; i--) order.push(i);
  } else if (align === "end") {
    for (let i = clamped; i >= 0; i--) order.push(i);
    for (let i = clamped + 1; i < size; i++) order.push(i);
  } else {
    order.push(clamped);
    for (let step = 1; step < size; step++) {
      if (clamped + step < size) order.push(clamped + step);
      if (clamped - step >= 0) order.push(clamped - step);
    }
  }

  return order;
};

const buildDefaultAppLayout = (maxCols: number, maxRows: number): Layout => {
  const cols = Math.max(1, maxCols);
  const rows = Math.max(1, maxRows);
  const occupied = new Set<string>();
  // Reserve the bottom-right cell for MichaelAi so icons never overlap him
  if (cols > 1 || rows > 1) {
    occupied.add(`${cols - 1},${rows - 1}`);
  }

  return APP_IDS.map((id) => {
    const placement = APP_ICON_POSITIONS[id];
    const zone = typeof placement === "string" ? placement : placement.zone;
    const colOffset = typeof placement === "string" ? 0 : placement.colOffset ?? 0;
    const rowOffset = typeof placement === "string" ? 0 : placement.rowOffset ?? 0;

    const { vAlign, hAlign, isHorizontalEdge } = parseAppIconZone(zone);
    const baseX =
      hAlign === "start" ? 0 : hAlign === "end" ? cols - 1 : Math.floor((cols - 1) / 2);
    const baseY =
      vAlign === "start" ? 0 : vAlign === "end" ? rows - 1 : Math.floor((rows - 1) / 2);

    const colOrder = buildAxisOrder(baseX + colOffset, hAlign, cols);
    const rowOrder = buildAxisOrder(baseY + rowOffset, vAlign, rows);

    let chosenX = colOrder[0] ?? 0;
    let chosenY = rowOrder[0] ?? 0;

    if (isHorizontalEdge) {
      outerRow: for (const cy of rowOrder) {
        for (const cx of colOrder) {
          if (!occupied.has(`${cx},${cy}`)) {
            chosenX = cx;
            chosenY = cy;
            break outerRow;
          }
        }
      }
    } else {
      outerCol: for (const cx of colOrder) {
        for (const cy of rowOrder) {
          if (!occupied.has(`${cx},${cy}`)) {
            chosenX = cx;
            chosenY = cy;
            break outerCol;
          }
        }
      }
    }

    occupied.add(`${chosenX},${chosenY}`);
    return {
      i: id,
      x: chosenX,
      y: chosenY,
      w: 1,
      h: 1,
      isResizable: false,
      isBounded: true,
    };
  });
};

const clampIconsToGrid = (layout: Layout, maxCols: number, maxRows: number): Layout => {
  const cols = Math.max(1, maxCols);
  const rows = Math.max(1, maxRows);
  const occupied = new Set<string>();
  // Reserve the bottom-right cell for MichaelAi
  if (cols > 1 || rows > 1) {
    occupied.add(`${cols - 1},${rows - 1}`);
  }

  return layout.map((item) => {
    let x = Math.min(Math.max(0, item.x), cols - 1);
    let y = Math.min(Math.max(0, item.y), rows - 1);

    if (occupied.has(`${x},${y}`)) {
      outer: for (let cx = 0; cx < cols; cx++) {
        for (let cy = 0; cy < rows; cy++) {
          if (!occupied.has(`${cx},${cy}`)) {
            x = cx;
            y = cy;
            break outer;
          }
        }
      }
    }

    occupied.add(`${x},${y}`);
    return { ...item, x, y };
  });
};

const TABS_META: Record<string, { title: string; icon: string; isRoundBadge?: boolean }> = {
  "tab-1": { title: "About Me", icon: "/media/osScreen/folderIcon.png" },
  "tab-2": { title: "Projects", icon: "/media/osScreen/folderIcon.png" },
  "tab-3": { title: "Employment", icon: "/media/osScreen/folderIcon.png" },
  "tab-4": { title: "Education", icon: "/media/osScreen/folderIcon.png" },
  "tab-5": { title: "Console", icon: "/media/osScreen/consoleicon.png" },
  "tab-6": { title: "Record Player", icon: "/media/osScreen/recordplayericon.png" },
  "tab-7": { title: "Notes", icon: "/media/osScreen/notesicon.png" },
  "tab-8": { title: "Recycle Bin", icon: "/media/osScreen/recyclebinicon.png" },
  "tab-9": { title: "Reviews", icon: "/media/osScreen/reviewsicon.png" },
  "tab-10": { title: "Games", icon: "/media/osScreen/folderIcon.png" },
  "tab-11": {
    title: "MichaelAi Chat",
    icon: "/media/osScreen/michaelfacetmp.png",
    isRoundBadge: true,
  },
  "tab-12": { title: "Travel Logs", icon: "/media/osScreen/travellogsicon.svg" },
  ...Object.fromEntries(
    OS_GAMES.map((game) => [game.tabId, { title: game.title, icon: game.icon }])
  ),
  "tab-instagram": { title: "Instagram", icon: "/media/osScreen/instagramLogo.png" },
  "tab-linkedin": { title: "LinkedIn", icon: "/media/osScreen/linkedinLogo.png" },
  "tab-github": { title: "GitHub", icon: "/media/osScreen/githubLogo.png", isRoundBadge: true },
};

const SOCIAL_TABS: readonly { id: string; platform: SocialPlatform }[] = [
  { id: "tab-instagram", platform: "instagram" },
  { id: "tab-linkedin", platform: "linkedin" },
  { id: "tab-github", platform: "github" },
];

const RECORD_PLAYER_COLLAPSED_H = 7;
const RECORD_PLAYER_EXPANDED_H = 11;
const RECORD_PLAYER_EXPANDED_MIN_W = 18;

const TABS_INIT_LAYOUT: Layout = [
  { i: "tab-1", x: 10, y: 1, w: 50, h: 20, minW: 12, minH: 8, isBounded: true },
  { i: "tab-2", x: 10, y: 1, w: 50, h: 20, minW: 12, minH: 8, isBounded: true },
  { i: "tab-3", x: 10, y: 1, w: 50, h: 20, minW: 12, minH: 8, isBounded: true },
  { i: "tab-4", x: 10, y: 1, w: 50, h: 20, minW: 12, minH: 8, isBounded: true },
  { i: "tab-5", x: 12, y: 2, w: 46, h: 18, minW: 16, minH: 10, isBounded: true },
  { i: "tab-6", x: 52, y: 0, w: 20, h: RECORD_PLAYER_COLLAPSED_H, minW: 15, minH: RECORD_PLAYER_COLLAPSED_H, isBounded: true },
  { i: "tab-7", x: 1, y: 6, w: 17, h: 8, minW: 13, minH: 7, isBounded: true },
  { i: "tab-8", x: 14, y: 2, w: 36, h: 16, minW: 16, minH: 10, isBounded: true },
  { i: "tab-9", x: 14, y: 2, w: 38, h: 18, minW: 16, minH: 10, isBounded: true },
  { i: "tab-10", x: 14, y: 2, w: 36, h: 16, minW: 16, minH: 10, isBounded: true },
  { i: "tab-11", x: 20, y: 2, w: 32, h: 17, minW: 18, minH: 11, isBounded: true },
  { i: "tab-12", x: 9, y: 1, w: 52, h: 20, minW: 20, minH: 12, isBounded: true },
  ...OS_GAMES.map((game) => ({
    i: game.tabId,
    x: 8,
    y: 1,
    w: 54,
    h: 21,
    minW: 20,
    minH: 12,
    isBounded: true,
  })),
  { i: "tab-instagram", x: 14, y: 1, w: 38, h: 20, minW: 14, minH: 10, isBounded: true },
  { i: "tab-linkedin", x: 16, y: 2, w: 40, h: 18, minW: 14, minH: 10, isBounded: true },
  { i: "tab-github", x: 12, y: 1, w: 46, h: 20, minW: 14, minH: 10, isBounded: true },
];

const getDefaultTabItem = (
  baseItem: LayoutItem,
  availWidth: number,
  availHeight: number
): LayoutItem => {
  const effectiveWidth = availWidth > 0 ? availWidth : 1440;
  const cols = Math.max(12, Math.floor(effectiveWidth / FLUID_STEP));
  const minW = Math.min(baseItem.minW ?? 12, cols);
  const w =
    baseItem.i === "tab-7"
      ? Math.min(cols, Math.max(minW, baseItem.w))
      : Math.min(
          cols,
          Math.max(minW, Math.round(cols * (baseItem.w / REFERENCE_COLS)))
        );
  const isTopRight = baseItem.i === "tab-6";
  const x = isTopRight
    ? Math.max(0, cols - w)
    : Math.min(
        Math.max(0, Math.round(cols * (baseItem.x / REFERENCE_COLS))),
        Math.max(0, cols - w)
      );

  if (availHeight <= 0) {
    return {
      ...baseItem,
      x,
      w,
      minW,
    };
  }

  const maxTotalRows = Math.max(1, Math.floor((availHeight - 10) / ROW_PITCH));
  const topRatio = DEFAULT_TAB_TOP_RATIO * Math.max(1, baseItem.y);
  const y = isTopRight
    ? 0
    : Math.min(
        Math.max(0, Math.round((availHeight * topRatio - 10) / ROW_PITCH)),
        Math.max(0, maxTotalRows - 1)
      );
  const maxFittingH = Math.max(1, maxTotalRows - y);
  const effectiveMinH = Math.min(baseItem.minH ?? 8, maxFittingH);
  const heightRatio =
    (baseItem.h / REFERENCE_HEIGHT_ROWS) * DEFAULT_TAB_HEIGHT_RATIO;
  const isFixedCompactH = isTopRight || baseItem.i === "tab-7";
  const h = isFixedCompactH
    ? Math.min(maxFittingH, baseItem.h)
    : Math.min(
        maxFittingH,
        Math.max(effectiveMinH, Math.round((availHeight * heightRatio + 10) / ROW_PITCH))
      );

  return {
    ...baseItem,
    x,
    y,
    w,
    h,
    minW,
    minH: effectiveMinH,
  };
};

const toZoomedOutItem = (
  item: LayoutItem,
  containerWidth: number,
  containerHeight: number,
  isRecordPlayerExpanded = false
): LayoutItem => {
  const targetCols = Math.max(12, Math.floor((containerWidth * 0.53) / FLUID_STEP));
  const targetHeight = containerHeight > 0 ? containerHeight * 0.68 : 400;
  const maxTotalRows = Math.max(1, Math.floor((targetHeight - 10) / ROW_PITCH));

  if (item.i === "tab-6") {
    const requiredH = isRecordPlayerExpanded
      ? RECORD_PLAYER_EXPANDED_H
      : RECORD_PLAYER_COLLAPSED_H;
    const requiredW = isRecordPlayerExpanded
      ? RECORD_PLAYER_EXPANDED_MIN_W
      : (item.minW ?? 15);
    const minW = Math.min(requiredW, targetCols);
    const newW = Math.min(targetCols, Math.max(minW, Math.round(item.w * 0.78)));
    const maxX = Math.max(0, targetCols - newW);
    const currentCols = Math.max(12, Math.floor((containerWidth > 0 ? containerWidth : 1440) / FLUID_STEP));
    const isNearRight = item.x + item.w >= currentCols - 2;
    const newX = isNearRight
      ? maxX
      : Math.min(Math.max(0, Math.round(item.x * 0.35)), maxX);

    const minH = Math.min(requiredH, maxTotalRows);
    const newH = Math.min(maxTotalRows, Math.max(minH, Math.round(item.h * 0.85)));
    const newY = Math.min(
      Math.max(0, Math.round(item.y * 0.5)),
      Math.max(0, maxTotalRows - newH)
    );

    return { ...item, x: newX, y: newY, w: newW, h: newH, minW, minH };
  }

  const minW = Math.min(item.minW ?? 12, targetCols);
  const newW = Math.min(targetCols, Math.max(minW, Math.round(item.w * 0.65)));
  const maxX = Math.max(0, targetCols - newW);
  const newX = Math.min(Math.max(0, Math.round(item.x * 0.35)), maxX);

  const newY = Math.min(
    Math.max(0, Math.round(item.y * 0.5)),
    Math.max(0, maxTotalRows - 1)
  );
  const maxFittingH = Math.max(1, maxTotalRows - newY);
  const minH = Math.min(item.minH ?? 8, maxFittingH);
  const newH = Math.min(maxFittingH, Math.max(minH, Math.round(item.h * 0.7)));

  return { ...item, x: newX, y: newY, w: newW, h: newH, minW, minH };
};

export default function OsScreen({
  onMatrixEscape,
  zoomScale = 1,
  isZoomedOut = false,
  bootCycle = 0,
  isPoweredOff = false,
  isInteractionDisabled = false,
  holdStartup = false,
  onBeforeNavigate,
  onZoomedCursorMove,
}: {
  onMatrixEscape?: () => void;
  zoomScale?: number;
  isZoomedOut?: boolean;
  bootCycle?: number;
  isPoweredOff?: boolean;
  isInteractionDisabled?: boolean;
  holdStartup?: boolean;
  onBeforeNavigate?: () => void;
  onZoomedCursorMove?: (offsetX: number, offsetY: number) => void;
}) {
  const [containerEl, setContainerEl] = useState<HTMLDivElement | null>(null);
  const [containerSize, setContainerSize] = useState<{
    width: number;
    height: number;
  }>({ width: 0, height: 0 });
  const [iconGridResetVersion, setIconGridResetVersion] = useState(0);
  // Layer 1: Track user-customized app icon layout (null = responsive default layout)
  const [customAppLayout, setCustomAppLayout] = useState<Layout | null>(null);
  const router = useRouter();
  const positionStrategy = useMemo(
    () => ({
      type: "transform" as const,
      scale: zoomScale,
      calcStyle: setTransform,
    }),
    [zoomScale]
  );
  const screenRef = useRef<HTMLDivElement>(null);
  const [screenEl, setScreenEl] = useState<HTMLDivElement | null>(null);
  const setScreenNode = useCallback((node: HTMLDivElement | null) => {
    screenRef.current = node;
    setScreenEl(node);
  }, []);
  const cursorRef = useRef<HTMLDivElement>(null);
  const pointerCursorRef = useRef<HTMLDivElement>(null);
  const [isBooting, setIsBooting] = useState(true);
  const [isTempleMode, setIsTempleMode] = useState(false);
  const isHiddenMusicUnlocked = useHiddenMusicUnlocked();
  const [hiddenTracks, setHiddenTracks] = useState<readonly Track[]>(
    DEFAULT_HIDDEN_TRACKS
  );
  const [foundMusicPopupId, setFoundMusicPopupId] = useState<number | null>(null);
  const foundMusicTimerRef = useRef<number | null>(null);
  const [bootMode, setBootMode] = useState<"mtos" | "temple">("mtos");
  const [localBootCycle, setLocalBootCycle] = useState(0);
  const templeTransitionTimersRef = useRef<number[]>([]);
  const isTempleTransitioningRef = useRef(false);
  const [welcomeStage, setWelcomeStage] = useState<WelcomeStage>("pending");
  const welcomeDismissTimerRef = useRef<number | null>(null);
  useEffect(() => {
    if (bootCycle > 0) {
      setIsBooting(true);
    }
  }, [bootCycle]);
  const [tvSnowPhase, setTvSnowPhase] = useState<TvSnowPhase>("idle");
  const tvSnowTimersRef = useRef<number[]>([]);

  useEffect(() => {
      return () => {
      tvSnowTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
      tvSnowTimersRef.current = [];
      templeTransitionTimersRef.current.forEach((timerId) =>
        window.clearTimeout(timerId)
      );
      templeTransitionTimersRef.current = [];
      if (foundMusicTimerRef.current !== null) {
        window.clearTimeout(foundMusicTimerRef.current);
        foundMusicTimerRef.current = null;
      }
      if (welcomeDismissTimerRef.current !== null) {
        window.clearTimeout(welcomeDismissTimerRef.current);
        welcomeDismissTimerRef.current = null;
      }
    };
  }, []);

  const triggerZoomOutSnow = () => {
    tvSnowTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
    setTvSnowPhase("in");
    tvSnowTimersRef.current = [
      window.setTimeout(() => setTvSnowPhase("out"), 1450),
      window.setTimeout(() => setTvSnowPhase("idle"), 2150),
    ];
  };

  const triggerTempleMode = useCallback(() => {
    if (isTempleTransitioningRef.current) return;
    isTempleTransitioningRef.current = true;

    tvSnowTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
    tvSnowTimersRef.current = [];
    templeTransitionTimersRef.current.forEach((timerId) =>
      window.clearTimeout(timerId)
    );
    templeTransitionTimersRef.current = [];

    setTvSnowPhase("in");
    templeTransitionTimersRef.current = [
      window.setTimeout(() => {
        didAutoOpenAboutRef.current = true;
        if (welcomeDismissTimerRef.current !== null) {
          window.clearTimeout(welcomeDismissTimerRef.current);
          welcomeDismissTimerRef.current = null;
        }
        setWelcomeStage("done");
        // Close the floating Console window so the built-in TempleOS home desktop & Adam.HC shell shine unobstructed
        setOpenTabs((prev) => ({ ...prev, "tab-5": false }));
        setMinimizedTabs((prev) => ({ ...prev, "tab-5": false }));
        setMaximizedTabs((prev) => ({ ...prev, "tab-5": false }));
        setDockOrder((prev) => prev.filter((id) => id !== "tab-5"));
        setIsTempleMode(true);
        setBootMode("temple");
        setIsBooting(true);
        setLocalBootCycle((prev) => prev + 1);
        triggerMichaelAiEvent("secret-temple-enter");
      }, 1100),
      window.setTimeout(() => {
        setTvSnowPhase("out");
      }, 1250),
      window.setTimeout(() => {
        setTvSnowPhase("idle");
        isTempleTransitioningRef.current = false;
      }, 1950),
    ];
  }, []);

  const exitTempleMode = useCallback(() => {
    setCustomAppLayout(null);
    setIconGridResetVersion((v) => v + 1);
    setIsTempleMode(false);
    setBootMode("mtos");
    triggerMichaelAiEvent("secret-temple-exit");
  }, []);

  const updateCursorPosition = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isBooting || isPoweredOff || isInteractionDisabled) {
      hideCursor();
      return;
    }

    const screen = screenRef.current;
    const cursor = cursorRef.current;
    const pointerCursor = pointerCursorRef.current;
    if (!screen || !cursor || !pointerCursor) return;

    const rect = screen.getBoundingClientRect();
    if (isZoomedOut && e.type === "mousemove" && onZoomedCursorMove) {
      const offsetX = (e.clientX - (rect.left + rect.width / 2)) * 0.3;
      const offsetY = (e.clientY - (rect.top + rect.height / 2)) * 0.3;
      onZoomedCursorMove(offsetX, offsetY);
    }
    const scaleX = rect.width / screen.offsetWidth || 1;
    const scaleY = rect.height / screen.offsetHeight || 1;
    const x = (e.clientX - rect.left) / scaleX;
    const y = (e.clientY - rect.top) / scaleY;

    const target = e.target as HTMLElement | null;
    const isPointer = Boolean(
      !target?.closest('[data-no-pointer-cursor="true"]') &&
        target?.closest(
          'button, a, [role="button"], input[type="button"], input[type="submit"], select, label[for], [class*="cursor-pointer"]'
        )
    );

    if (isPointer) {
      // Offset by (-11px, -2px) so the fingertip in windowsXpCursorPoint.png (~41% X, ~8% Y at 28px) aligns with the real click point
      pointerCursor.style.transform = `translate3d(${x - 11}px, ${y - 2}px, 0)`;
      pointerCursor.style.opacity = "1";
      cursor.style.opacity = "0";
    } else {
      // Offset x by -5px so the arrow tip in windowsXpCursor.png (~20% from left edge at 28px width) aligns with the real click point
      cursor.style.transform = `translate3d(${x - 5}px, ${y}px, 0)`;
      cursor.style.opacity = "1";
      pointerCursor.style.opacity = "0";
    }
  };

  const hideCursor = () => {
    if (cursorRef.current) {
      cursorRef.current.style.opacity = "0";
    }
    if (pointerCursorRef.current) {
      pointerCursorRef.current.style.opacity = "0";
    }
  };

  useEffect(() => {
    if (isBooting || isPoweredOff || isInteractionDisabled) {
      hideCursor();
    }
  }, [isBooting, isPoweredOff, isInteractionDisabled]);

  // Measure desktop area width & height above the dock whenever mounted (including returning from TempleOS)
  useEffect(() => {
    if (!containerEl) return;
    const update = () => {
      const nextW = Math.round(containerEl.clientWidth);
      const nextH = Math.round(containerEl.clientHeight);
      setContainerSize((prev) =>
        prev.width === nextW && prev.height === nextH
          ? prev
          : { width: nextW, height: nextH }
      );
    };
    const rafId = window.requestAnimationFrame(update);
    const observer = new ResizeObserver(update);
    observer.observe(containerEl);
      return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [containerEl]);

  const width = containerSize.width;
  const containerHeight = containerSize.height;
  const mounted = width > 0 && containerHeight > 0;

  // Fluid window/tab grid sizing (~20px small step for smooth, free placement)
  const fluidCols = Math.max(1, Math.floor(width / FLUID_STEP));

  // Responsive icon grid metrics (shrinks icon sizing & updates grid when screen is small)
  // +1 slot reserved in bottom-right corner for MichaelAi
  const iconGrid = useMemo(
    () => computeIconGridMetrics(width, containerHeight, APP_IDS.length + 1),
    [width, containerHeight]
  );

  // Derive active icon layout so all apps always fit within the current icon grid
  const appLayout = useMemo<Layout>(() => {
    if (!customAppLayout) {
      return buildDefaultAppLayout(iconGrid.cols, iconGrid.maxRows);
    }
    return clampIconsToGrid(customAppLayout, iconGrid.cols, iconGrid.maxRows);
  }, [customAppLayout, iconGrid.cols, iconGrid.maxRows]);

  const iconConstraints = useMemo<LayoutConstraint[]>(() => {
    const maxX = Math.max(0, iconGrid.cols - 1);
    const maxY = Math.max(0, iconGrid.maxRows - 1);

    const keepIconsInScreen: LayoutConstraint = {
      name: "keepIconsInScreen",
      constrainPosition(_item, x, y) {
        let nx = Math.min(Math.max(0, x), maxX);
        const ny = Math.min(Math.max(0, y), maxY);
        if ((maxX > 0 || maxY > 0) && nx === maxX && ny === maxY) {
          nx = Math.max(0, maxX - 1);
        }
        return { x: nx, y: ny };
      },
    };

    return [gridBounds, minMaxSize, keepIconsInScreen];
  }, [iconGrid.cols, iconGrid.maxRows]);

  const tabConstraints = useMemo<LayoutConstraint[]>(() => {
    // Each fluid row is rowHeight (20) + default vertical margin (10) = 30px; top margin is 10px.
    // Keep at least 60px of the tab's top sticking out above containerHeight (which ends at the dock).
    const maxTabY =
      containerHeight > 0
        ? Math.max(0, Math.floor((containerHeight - 70) / (FLUID_STEP + 10)))
        : 20;

    const keepHeaderAboveDock: LayoutConstraint = {
      name: "keepHeaderAboveDock",
      constrainPosition(_item, x, y) {
        return {
          x,
          y: Math.min(Math.max(0, y), maxTabY),
        };
      },
    };

    return [gridBounds, minMaxSize, keepHeaderAboveDock];
  }, [containerHeight]);

  // Layer 2: Open tabs layout
  const [tabsLayout, setTabsLayout] = useState<Layout>(TABS_INIT_LAYOUT);
  const prevZoomedOutRef = useRef(isZoomedOut);
  const savedZoomedInLayoutRef = useRef<Layout | null>(null);
  const savedZoomedInSizeRef = useRef<{ width: number; height: number } | null>(null);

  useEffect(() => {
    if (prevZoomedOutRef.current === isZoomedOut) return;
    prevZoomedOutRef.current = isZoomedOut;

    if (isZoomedOut) {
      savedZoomedInSizeRef.current = { width, height: containerHeight };
      const isRecordPlayerExpanded = !isRecordPlayerCollapsedRef.current;
      setTabsLayout((current) => {
        savedZoomedInLayoutRef.current = current;
        return current.map((item) =>
          toZoomedOutItem(item, width, containerHeight, isRecordPlayerExpanded)
        );
      });
    } else if (savedZoomedInLayoutRef.current) {
      setTabsLayout(savedZoomedInLayoutRef.current);
    }
  }, [isZoomedOut, width, containerHeight]);

  // Track visibility, minimized, and maximized states of each tab window
  const [openTabs, setOpenTabs] = useState<Record<string, boolean>>({
    'tab-1': false,
    'tab-2': false,
    'tab-3': false,
    'tab-4': false,
    'tab-5': false,
    'tab-6': false,
    'tab-7': false,
    'tab-8': false,
    'tab-9': false,
    'tab-10': false,
    'tab-11': false,
    'tab-12': false,
    ...Object.fromEntries(OS_GAMES.map((game) => [game.tabId, false])),
    'tab-instagram': false,
    'tab-linkedin': false,
    'tab-github': false,
  });
  const [minimizedTabs, setMinimizedTabs] = useState<Record<string, boolean>>({
    'tab-1': false,
    'tab-2': false,
    'tab-3': false,
    'tab-4': false,
    'tab-5': false,
    'tab-6': false,
    'tab-7': false,
    'tab-8': false,
    'tab-9': false,
    'tab-10': false,
    'tab-11': false,
    'tab-12': false,
    ...Object.fromEntries(OS_GAMES.map((game) => [game.tabId, false])),
    'tab-instagram': false,
    'tab-linkedin': false,
    'tab-github': false,
  });
  const [maximizedTabs, setMaximizedTabs] = useState<Record<string, boolean>>({
    'tab-1': false,
    'tab-2': false,
    'tab-3': false,
    'tab-4': false,
    'tab-5': false,
    'tab-6': false,
    'tab-7': false,
    'tab-8': false,
    'tab-9': false,
    'tab-10': false,
    'tab-11': false,
    'tab-12': false,
    ...Object.fromEntries(OS_GAMES.map((game) => [game.tabId, false])),
    'tab-instagram': false,
    'tab-linkedin': false,
    'tab-github': false,
  });
  const [dockOrder, setDockOrder] = useState<string[]>([]);
  const [isInteractingTab, setIsInteractingTab] = useState(false);

  const effectiveTabsLayout = useMemo<Layout>(
    () =>
      tabsLayout.map((item) => ({
        ...item,
        isDraggable: !maximizedTabs[item.i],
        isResizable: !maximizedTabs[item.i],
      })),
    [tabsLayout, maximizedTabs]
  );

  // Track z-index so the most recently clicked/opened tab jumps to the front
  const [activeZ, setActiveZ] = useState<Record<string, number>>({
    'tab-1': 2,
    'tab-2': 3,
    'tab-3': 4,
    'tab-4': 5,
    'tab-5': 9,
    'tab-6': 10,
    'tab-7': 11,
    'tab-8': 12,
    'tab-9': 13,
    'tab-10': 14,
    'tab-11': 15 + OS_GAMES.length,
    'tab-12': 16 + OS_GAMES.length,
    ...Object.fromEntries(OS_GAMES.map((game, idx) => [game.tabId, 15 + idx])),
    'tab-instagram': 6,
    'tab-linkedin': 7,
    'tab-github': 8,
  });

  // Bring tab to front of all other tabs when clicked on
  const topZRef = useRef(16 + OS_GAMES.length);
  const allocateNextZ = useCallback(() => {
    topZRef.current += 1;
    return topZRef.current;
  }, []);
  const bringToFront = useCallback(
    (id: string) => {
      const next = allocateNextZ();
      setActiveZ((current) => ({ ...current, [id]: next }));
    },
    [allocateNextZ]
  );

  // Open the tab when requested and reset it to proportional default bounds
  const didDragIconRef = useRef(false);
  const didAutoOpenAboutRef = useRef(false);

  const resetTabBounds = (tabId: string) => {
    const defaultItem = TABS_INIT_LAYOUT.find((item) => item.i === tabId);
    if (!defaultItem) return;

    const resetItem = getDefaultTabItem(defaultItem, width, containerHeight);
    setTabsLayout((current) =>
      current.map((item) => (item.i === tabId ? { ...item, ...resetItem } : item))
    );
    if (savedZoomedInLayoutRef.current) {
      const zoomedInDefault = getDefaultTabItem(
        defaultItem,
        savedZoomedInSizeRef.current?.width ?? width,
        savedZoomedInSizeRef.current?.height ?? containerHeight
      );
      savedZoomedInLayoutRef.current = savedZoomedInLayoutRef.current.map((item) =>
        item.i === tabId ? { ...item, ...zoomedInDefault } : item
      );
    }
  };

  const openTabWindow = (tabId: string, silent = false) => {
    if (tabId === "tab-1") {
      didAutoOpenAboutRef.current = true;
    }

    setOpenTabs((prev) => ({ ...prev, [tabId]: true }));
    setMinimizedTabs((prev) => ({ ...prev, [tabId]: false }));
    setMaximizedTabs((prev) => ({ ...prev, [tabId]: false }));
    setDockOrder((prev) => (prev.includes(tabId) ? prev : [...prev, tabId]));

    resetTabBounds(tabId);
    bringToFront(tabId);

    if (!silent && tabId !== "tab-11") {
      const gameMatch = OS_GAMES.find((g) => g.tabId === tabId);
      if (gameMatch) {
        triggerMichaelAiEvent("game-open", { label: gameMatch.title });
      } else if (
        tabId in TABS_META &&
        (tabId.startsWith("tab-") && tabId !== "tab-10" || tabId === "tab-10")
      ) {
        triggerMichaelAiEvent(tabId as MichaelAiEventName);
      }
    }
  };

  const openAppFromIcon = (tabId: string) => {
    if (didDragIconRef.current) return;
    openTabWindow(tabId);
  };

  const navigateToRoute = (href: string) => {
    stopRetroSpeakerImmediately();
    onBeforeNavigate?.();
    document.querySelectorAll("audio").forEach((el) => {
      try {
        el.pause();
      } catch {
        // Ignore pause error
      }
    });
    router.push(href);
  };

  const openRouteFromIcon = (href: string) => {
    if (didDragIconRef.current) return;
    if (href === "/professional") {
      triggerMichaelAiEvent("professional-site");
    }
    navigateToRoute(href);
  };

  const openTabWindowRef = useRef(openTabWindow);
  openTabWindowRef.current = openTabWindow;

  useEffect(() => {
    if (holdStartup || isBooting || isPoweredOff || didAutoOpenAboutRef.current) return;
    if (welcomeStage === "showing" || welcomeStage === "fading-out") return;

    let seenInSession = false;
    if (!IS_DEV) {
      try {
        seenInSession = window.sessionStorage.getItem(WELCOME_SESSION_KEY) === "1";
      } catch {
        seenInSession = false;
      }
    }

    if (seenInSession || welcomeStage === "done") {
      if (welcomeStage !== "done") {
        setWelcomeStage("done");
      }
      // Wait for the 700ms boot screen fade-out plus a short pause before opening About Me & Record Player
      const timer = window.setTimeout(() => {
        didAutoOpenAboutRef.current = true;
        openTabWindowRef.current("tab-1", true);
        openTabWindowRef.current("tab-6", true);
      }, 950);

        return () => window.clearTimeout(timer);
    }

    // First visit of the session: wait for the 700ms boot screen fade-out before popping up the welcome prompt
    const promptTimer = window.setTimeout(() => {
      setWelcomeStage("showing");
    }, 750);

      return () => window.clearTimeout(promptTimer);
  }, [holdStartup, isBooting, isPoweredOff, welcomeStage]);

  const markWelcomeSeen = () => {
    try {
      window.sessionStorage.setItem(WELCOME_SESSION_KEY, "1");
    } catch {
      // Ignore storage failures (e.g. restricted private browsing)
    }
  };

  const handleWelcomeMainSite = () => {
    if (welcomeStage !== "showing") return;
    markWelcomeSeen();
    setWelcomeStage("fading-out");

    if (welcomeDismissTimerRef.current !== null) {
      window.clearTimeout(welcomeDismissTimerRef.current);
    }
    welcomeDismissTimerRef.current = window.setTimeout(() => {
      welcomeDismissTimerRef.current = null;
      didAutoOpenAboutRef.current = true;
      setWelcomeStage("done");
      openTabWindowRef.current("tab-1", true);
      openTabWindowRef.current("tab-6", true);
    }, 420);
  };

  const handleWelcomeProfessionalSite = () => {
    if (welcomeStage !== "showing") return;
    markWelcomeSeen();
    setWelcomeStage("done");
    navigateToRoute("/professional");
  };

  // Open an embedded social media tab (or focus/restore it if already open)
  const [fileExplorerNavs, setFileExplorerNavs] = useState<
    Record<string, FileExplorerNavCommand | null>
  >({});
  const [expandedPreviewFile, setExpandedPreviewFile] =
    useState<FileExplorerFile | null>(null);
  const [scamsDisabled, setScamsDisabled] = useState(false);
  const [adamModeEnabled, setAdamModeEnabled] = useState(false);
  const gamesDirectory = useMemo(
    () => getGamesDirectory(adamModeEnabled),
    [adamModeEnabled]
  );
  const [isGuitarGameActive, setIsGuitarGameActive] = useState(false);

  useEffect(() => {
    const handleShredMode = (e: Event) => {
      const detail = (e as CustomEvent<{ active?: boolean }>).detail;
      setIsGuitarGameActive(Boolean(detail?.active));
    };
    window.addEventListener("mtos:shred-mode", handleShredMode);
      return () => window.removeEventListener("mtos:shred-mode", handleShredMode);
  }, []);
  const navNonceRef = useRef(1);

  useEffect(() => {
    if (!expandedPreviewFile) return;

    if (expandedPreviewFile.name.toLowerCase().includes("crazydoggy")) {
      triggerMichaelAiEvent("recycle-homework");
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setExpandedPreviewFile(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
      return () => window.removeEventListener("keydown", handleKeyDown);
  }, [expandedPreviewFile]);

  const syncFileExplorerFromConsole = (tabId: string, pathIds: string[]) => {
    if (!openTabs[tabId]) return;
    setFileExplorerNavs((prev) => ({
      ...prev,
      [tabId]: {
        pathIds,
        previewFileId: null,
        nonce: navNonceRef.current++,
      },
    }));
  };

  const openFileExplorerFromConsole = (
    tabId: string,
    pathIds: string[],
    previewFileId?: string | null
  ) => {
    openTabWindow(tabId);
    setFileExplorerNavs((prev) => ({
      ...prev,
      [tabId]: {
        pathIds,
        previewFileId: previewFileId ?? null,
        nonce: navNonceRef.current++,
      },
    }));
  };

  const openSocialTab = (tabId: string) => {
    const alreadyOpen = Boolean(openTabs[tabId]);
    setOpenTabs((prev) => ({ ...prev, [tabId]: true }));
    setMinimizedTabs((prev) => ({ ...prev, [tabId]: false }));
    setDockOrder((prev) => (prev.includes(tabId) ? prev : [...prev, tabId]));

    if (!alreadyOpen) {
      setMaximizedTabs((prev) => ({ ...prev, [tabId]: false }));
      resetTabBounds(tabId);
    }

    bringToFront(tabId);
  };

  const minimizeTab = (tabId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setMinimizedTabs((prev) => ({ ...prev, [tabId]: true }));
  };

  const toggleMaximizeTab = (tabId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setMaximizedTabs((prev) => ({ ...prev, [tabId]: !prev[tabId] }));
    setMinimizedTabs((prev) => ({ ...prev, [tabId]: false }));
    bringToFront(tabId);
  };

  const restoreTabFromDock = (tabId: string) => {
    setMinimizedTabs((prev) => ({ ...prev, [tabId]: false }));
    bringToFront(tabId);
  };

  // Close the tab window
  const closeTab = (tabId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (tabId === "tab-6") {
      recordPlayerExpandedHeightRef.current = null;
      isRecordPlayerCollapsedRef.current = true;
    }
    setOpenTabs((prev) => ({ ...prev, [tabId]: false }));
    setMinimizedTabs((prev) => ({ ...prev, [tabId]: false }));
    setMaximizedTabs((prev) => ({ ...prev, [tabId]: false }));
    setDockOrder((prev) => prev.filter((id) => id !== tabId));
  };

  const recordPlayerExpandedHeightRef = useRef<number | null>(null);
  const isRecordPlayerCollapsedRef = useRef(true);

  const handleRecordPlayerControlsCollapseChange = (collapsed: boolean) => {
    isRecordPlayerCollapsedRef.current = collapsed;
    if (maximizedTabs["tab-6"]) return;

    const totalRowsForHeight = (availH: number) =>
      availH > 0
        ? Math.max(RECORD_PLAYER_COLLAPSED_H, Math.floor((availH - 10) / ROW_PITCH))
        : 24;

    setTabsLayout((current) =>
      current.map((item) => {
        if (item.i !== "tab-6") return item;
        if (collapsed) {
          if (item.h > RECORD_PLAYER_COLLAPSED_H) {
            recordPlayerExpandedHeightRef.current = item.h;
          }
          return {
            ...item,
            h: RECORD_PLAYER_COLLAPSED_H,
            minH: RECORD_PLAYER_COLLAPSED_H,
          };
        }
        const totalRows = totalRowsForHeight(containerHeight);
        const restoredH = Math.min(
          totalRows,
          Math.max(
            RECORD_PLAYER_EXPANDED_H,
            recordPlayerExpandedHeightRef.current ?? RECORD_PLAYER_EXPANDED_H
          )
        );
        const nextY = Math.min(item.y, Math.max(0, totalRows - restoredH));
        const minW = Math.min(RECORD_PLAYER_EXPANDED_MIN_W, fluidCols);
        const nextW = Math.max(item.w, minW);
        const nextX = Math.min(item.x, Math.max(0, fluidCols - nextW));
        return {
          ...item,
          x: nextX,
          y: nextY,
          w: nextW,
          h: restoredH,
          minW,
          minH: Math.min(RECORD_PLAYER_EXPANDED_H, totalRows),
        };
      })
    );

    if (savedZoomedInLayoutRef.current) {
      const savedSize = savedZoomedInSizeRef.current;
      const savedTotalRows = totalRowsForHeight(savedSize?.height ?? containerHeight);
      const savedCols = Math.max(
        12,
        Math.floor(((savedSize?.width ?? width) || 1440) / FLUID_STEP)
      );
      savedZoomedInLayoutRef.current = savedZoomedInLayoutRef.current.map((item) => {
        if (item.i !== "tab-6") return item;
        if (collapsed) {
          return {
            ...item,
            h: RECORD_PLAYER_COLLAPSED_H,
            minH: RECORD_PLAYER_COLLAPSED_H,
          };
        }
        const restoredH = Math.min(
          savedTotalRows,
          Math.max(
            RECORD_PLAYER_EXPANDED_H,
            recordPlayerExpandedHeightRef.current ?? RECORD_PLAYER_EXPANDED_H
          )
        );
        const nextY = Math.min(item.y, Math.max(0, savedTotalRows - restoredH));
        const minW = Math.min(RECORD_PLAYER_EXPANDED_MIN_W, savedCols);
        const nextW = Math.max(item.w, minW);
        const nextX = Math.min(item.x, Math.max(0, savedCols - nextW));
        return {
          ...item,
          x: nextX,
          y: nextY,
          w: nextW,
          h: restoredH,
          minW,
          minH: Math.min(RECORD_PLAYER_EXPANDED_H, savedTotalRows),
        };
      });
    }
  };

  const dockItems = useMemo<DockTabItem[]>(() => {
    const visibleTabs = dockOrder.filter((id) => openTabs[id] && !minimizedTabs[id]);
    let focusedId: string | null = null;
    let highestZ = -Infinity;
    for (const id of visibleTabs) {
      const z = activeZ[id] ?? 0;
      if (z >= highestZ) {
        highestZ = z;
        focusedId = id;
      }
    }

    return dockOrder
      .filter((id) => openTabs[id] && TABS_META[id])
      .map((id) => ({
        id,
        title: TABS_META[id].title,
        icon: TABS_META[id].icon,
        isRoundBadge: TABS_META[id].isRoundBadge,
        isMinimized: Boolean(minimizedTabs[id]),
        isFocused: id === focusedId,
      }));
  }, [dockOrder, openTabs, minimizedTabs, activeZ]);

  useEffect(() => {
    preloadRetroUiSound(COMPUTER_CLICK_SFX_SRC);
  }, []);

  const handleScreenClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isBooting || isPoweredOff || isInteractionDisabled || didDragIconRef.current) return;

    const target = e.target as HTMLElement | null;
    const buttonEl = target?.closest(
      'button, [role="button"], input[type="button"], input[type="submit"]'
    );
    if (!buttonEl) return;

    if (
      (buttonEl as HTMLButtonElement).disabled ||
      buttonEl.getAttribute("aria-disabled") === "true"
    ) {
      return;
    }

    playRetroUiSound(COMPUTER_CLICK_SFX_SRC, 0.45);
  };

  const handleUnlockHiddenMusic = useCallback(() => {
    unlockHiddenMusic();
    void fetch(apiUrl("/api/hidden-music"), { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { tracks?: unknown } | null) => {
        if (!data || !Array.isArray(data.tracks) || data.tracks.length === 0) {
          return;
        }
        const validTracks = data.tracks.filter(
          (item): item is Track =>
            typeof item === "object" &&
            item !== null &&
            typeof (item as Track).id === "string" &&
            typeof (item as Track).title === "string" &&
            typeof (item as Track).artist === "string" &&
            typeof (item as Track).src === "string" &&
            typeof (item as Track).labelColor === "string"
        );
        if (validTracks.length > 0) {
          setHiddenTracks(validTracks);
        }
      })
      .catch(() => {});
  }, []);

  const handleVinylCollected = useCallback(() => {
    if (foundMusicTimerRef.current !== null) {
      window.clearTimeout(foundMusicTimerRef.current);
    }
    setFoundMusicPopupId((id) => (id ?? 0) + 1);
    foundMusicTimerRef.current = window.setTimeout(() => {
      foundMusicTimerRef.current = null;
      setFoundMusicPopupId(null);
    }, 1500);
  }, []);

  return (
    <div
      ref={setScreenNode}
      onClickCapture={handleScreenClickCapture}
      onMouseMove={updateCursorPosition}
      onMouseEnter={updateCursorPosition}
      onMouseLeave={hideCursor}
      className={`${
        isPoweredOff || isInteractionDisabled || holdStartup ? "" : "os-custom-cursor "
      }${
        isTempleMode
          ? "temple-os-root bg-[#efefef]"
          : "os-font-tahoma bg-green-100"
      } relative flex flex-col flex-1 w-full h-full overflow-hidden select-none`}
    >
      {isTempleMode ? (
        <TempleOsScreen
          isBooting={isBooting}
          isPoweredOff={isPoweredOff}
          isInteractionDisabled={isInteractionDisabled}
          isZoomedOut={isZoomedOut}
          isInteractingTab={isInteractingTab}
          scamsDisabled={scamsDisabled}
          isGuitarGameActive={isGuitarGameActive}
          adamModeEnabled={adamModeEnabled}
          isHiddenMusicUnlocked={isHiddenMusicUnlocked}
          hiddenTracks={hiddenTracks}
          gamesDirectory={gamesDirectory}
          openTabs={openTabs}
          minimizedTabs={minimizedTabs}
          maximizedTabs={maximizedTabs}
          dockOrder={dockOrder}
          activeZ={activeZ}
          fileExplorerNavs={fileExplorerNavs}
          expandedPreviewFile={expandedPreviewFile}
          screenEl={screenEl}
          allocateNextZ={allocateNextZ}
          bringToFront={bringToFront}
          openTabWindow={openTabWindow}
          openSocialTab={openSocialTab}
          minimizeTab={minimizeTab}
          toggleMaximizeTab={toggleMaximizeTab}
          restoreTabFromDock={restoreTabFromDock}
          closeTab={closeTab}
          syncFileExplorerFromConsole={syncFileExplorerFromConsole}
          openFileExplorerFromConsole={openFileExplorerFromConsole}
          navigateToRoute={navigateToRoute}
          setExpandedPreviewFile={setExpandedPreviewFile}
          setScamsDisabled={setScamsDisabled}
          onEnableAdamMode={() => setAdamModeEnabled(true)}
          onTriggerTempleMode={triggerTempleMode}
          onExitTempleMode={exitTempleMode}
          onMatrixEscape={onMatrixEscape}
          onZoomOutStart={triggerZoomOutSnow}
          onRecordPlayerControlsCollapseChange={
            handleRecordPlayerControlsCollapseChange
          }
        />
      ) : (
        <>
          <img
            src="/media/osScreen/pixel-background.png"
            alt=""
            className="[image-rendering:pixelated] absolute w-full h-full pointer-events-none select-none"
          />
          <TreeSquirrelEasterEgg
            isEnabled={
              !isBooting &&
              !isPoweredOff &&
              !isInteractionDisabled &&
              welcomeStage === "done"
            }
            isUnlocked={isHiddenMusicUnlocked}
            onUnlockHiddenMusic={handleUnlockHiddenMusic}
            onVinylCollected={handleVinylCollected}
          />
          <div
            ref={setContainerEl}
            className="relative z-[5] w-full mb-20 flex-1 overflow-hidden pointer-events-none"
          >
        {mounted && (
          <>
            {/* ================= LAYER 1: APP ICONS GRID ================= */}
            <div className="absolute inset-0 z-0 pointer-events-none">
              <ReactGridLayout
                key={`app-icons-${iconGridResetVersion}`}
                layout={appLayout}
                autoSize={false}
                className="h-full"
                width={width}
                compactor={iconCompactor}
                positionStrategy={positionStrategy}
                constraints={iconConstraints}
                gridConfig={{
                  cols: iconGrid.cols,
                  rowHeight: iconGrid.rowHeight,
                  maxRows: iconGrid.maxRows,
                  margin: [iconGrid.margin, iconGrid.margin],
                  containerPadding: [iconGrid.margin, iconGrid.margin],
                }}
                onDrag={() => {
                  didDragIconRef.current = true;
                }}
                onDragStop={(newLayout, oldItem, newItem) => {
                  const moved =
                    oldItem != null &&
                    newItem != null &&
                    (oldItem.x !== newItem.x || oldItem.y !== newItem.y);
                  if (moved) {
                    setCustomAppLayout(
                      newLayout.map((item) => ({
                        ...item,
                        isResizable: false,
                        isBounded: true,
                      }))
                    );
                  }
                  if (didDragIconRef.current) {
                    setTimeout(() => {
                      didDragIconRef.current = false;
                    }, 0);
                  }
                }}
              >
                <div key="a" className="flex items-center justify-center pointer-events-auto">
                  <AppIcon
                    onAction={() => openAppFromIcon("tab-1")}
                    source="/media/osScreen/folderIcon.png"
                    appName="About Me"
                    cellWidth={iconGrid.cellWidth}
                    iconSize={iconGrid.iconSize}
                    fontSize={iconGrid.fontSize}
                    padding={iconGrid.padding}
                    gap={iconGrid.gap}
                  />
                </div>
                <div key="b" className="flex items-center justify-center pointer-events-auto">
                  <AppIcon
                    onAction={() => openAppFromIcon("tab-2")}
                    source="/media/osScreen/folderIcon.png"
                    appName="Projects"
                    cellWidth={iconGrid.cellWidth}
                    iconSize={iconGrid.iconSize}
                    fontSize={iconGrid.fontSize}
                    padding={iconGrid.padding}
                    gap={iconGrid.gap}
                  />
                </div>
                <div key="c" className="flex items-center justify-center pointer-events-auto">
                  <AppIcon
                    onAction={() => {openAppFromIcon("tab-3")}}
                    source="/media/osScreen/folderIcon.png"
                    appName="Employment"
                    cellWidth={iconGrid.cellWidth}
                    iconSize={iconGrid.iconSize}
                    fontSize={iconGrid.fontSize}
                    padding={iconGrid.padding}
                    gap={iconGrid.gap}
                  />
                </div> {/* "code=good" -Wyatt White */}
                <div key="d" className="flex items-center justify-center pointer-events-auto">
                  <AppIcon
                    onAction={() => {openAppFromIcon("tab-4")}}
                    source="/media/osScreen/folderIcon.png"
                    appName="Education"
                    cellWidth={iconGrid.cellWidth}
                    iconSize={iconGrid.iconSize}
                    fontSize={iconGrid.fontSize}
                    padding={iconGrid.padding}
                    gap={iconGrid.gap}
                  />
                </div>
                {/* Temporary icon asset (/media/osScreen/michaelfacetmp.png); swap for a custom Y2K pixel icon when ready */}
                <div key="e" className="flex items-center justify-center pointer-events-auto">
                  <AppIcon
                    onAction={() => openRouteFromIcon("/professional")}
                    source="/media/osScreen/michaelfacetmp.png"
                    appName="Professional"
                    cellWidth={iconGrid.cellWidth}
                    iconSize={iconGrid.iconSize}
                    fontSize={iconGrid.fontSize}
                    padding={iconGrid.padding}
                    gap={iconGrid.gap}
                  />
                </div>
                <div key="f" className="flex items-center justify-center pointer-events-auto">
                  <AppIcon
                    onAction={() => openAppFromIcon("tab-5")}
                    source="/media/osScreen/consoleicon.png"
                    appName="Console"
                    cellWidth={iconGrid.cellWidth}
                    iconSize={iconGrid.iconSize}
                    fontSize={iconGrid.fontSize}
                    padding={iconGrid.padding}
                    gap={iconGrid.gap}
                  />
                </div>
                <div key="g" className="flex items-center justify-center pointer-events-auto">
                  <AppIcon
                    onAction={() => openAppFromIcon("tab-6")}
                    source="/media/osScreen/recordplayericon.png"
                    appName="Record Player"
                    cellWidth={iconGrid.cellWidth}
                    iconSize={iconGrid.iconSize}
                    fontSize={iconGrid.fontSize}
                    padding={iconGrid.padding}
                    gap={iconGrid.gap}
                  />
                </div>
                <div key="h" className="flex items-center justify-center pointer-events-auto">
                  <AppIcon
                    onAction={() => openAppFromIcon("tab-7")}
                    source="/media/osScreen/notesicon.png"
                    appName="Notes"
                    cellWidth={iconGrid.cellWidth}
                    iconSize={iconGrid.iconSize}
                    fontSize={iconGrid.fontSize}
                    padding={iconGrid.padding}
                    gap={iconGrid.gap}
                  />
                </div>
                <div key="i" className="flex items-center justify-center pointer-events-auto">
                  <AppIcon
                    onAction={() => openAppFromIcon("tab-8")}
                    source="/media/osScreen/recyclebinicon.png"
                    appName="Recycle Bin"
                    cellWidth={iconGrid.cellWidth}
                    iconSize={iconGrid.iconSize}
                    fontSize={iconGrid.fontSize}
                    padding={iconGrid.padding}
                    gap={iconGrid.gap}
                  />
                </div>
                <div key="j" className="flex items-center justify-center pointer-events-auto">
                  <AppIcon
                    onAction={() => openAppFromIcon("tab-9")}
                    source="/media/osScreen/reviewsicon.png"
                    appName="Reviews"
                    cellWidth={iconGrid.cellWidth}
                    iconSize={iconGrid.iconSize}
                    fontSize={iconGrid.fontSize}
                    padding={iconGrid.padding}
                    gap={iconGrid.gap}
                  />
                </div>
                <div key="k" className="flex items-center justify-center pointer-events-auto">
                  <AppIcon
                    onAction={() => openAppFromIcon("tab-10")}
                    source="/media/osScreen/folderIcon.png"
                    appName="Games"
                    cellWidth={iconGrid.cellWidth}
                    iconSize={iconGrid.iconSize}
                    fontSize={iconGrid.fontSize}
                    padding={iconGrid.padding}
                    gap={iconGrid.gap}
                  />
                </div>
                <div key="l" className="flex items-center justify-center pointer-events-auto">
                  <AppIcon
                    onAction={() => openAppFromIcon("tab-12")}
                    source="/media/osScreen/travellogsicon.svg"
                    appName="Travel Logs"
                    cellWidth={iconGrid.cellWidth}
                    iconSize={iconGrid.iconSize}
                    fontSize={iconGrid.fontSize}
                    padding={iconGrid.padding}
                    gap={iconGrid.gap}
                  />
                </div>
              </ReactGridLayout>
            </div>

            {/* ================= LAYER 2: OPEN TABS / WINDOWS GRID ================= */}
            {/* pointer-events-none lets clicks on empty space pass through to the icons below */}
            <div className="absolute inset-0 z-10 pointer-events-none">
              <ReactGridLayout
                layout={effectiveTabsLayout}
                autoSize={false}
                className="h-full"
                onLayoutChange={(newLayout) =>
                  setTabsLayout((prev) =>
                    newLayout.map((item) => {
                      if (maximizedTabs[item.i]) {
                        return prev.find((p) => p.i === item.i) ?? item;
                      }
                      return item;
                    })
                  )
                }
                width={width}
                compactor={tabCompactor}
                positionStrategy={positionStrategy}
                constraints={tabConstraints}
                gridConfig={{ cols: fluidCols, rowHeight: FLUID_STEP }}
                onDragStart={(_layout, _oldItem, newItem) => {
                  setIsInteractingTab(true);
                  if (newItem) bringToFront(newItem.i);
                }}
                onDragStop={() => setIsInteractingTab(false)}
                onResizeStart={(_layout, _oldItem, newItem) => {
                  setIsInteractingTab(true);
                  if (newItem) bringToFront(newItem.i);
                }}
                onResizeStop={() => setIsInteractingTab(false)}
              >
                {/* Tab 1 */}
                <div
                  key="tab-1"
                  style={{ zIndex: activeZ["tab-1"] ?? 2 }}
                  onMouseDown={() => bringToFront("tab-1")}
                  className={`${
                    openTabs["tab-1"] && !minimizedTabs["tab-1"]
                      ? "pointer-events-auto"
                      : "pointer-events-none"
                  } ${
                    openTabs["tab-1"] && !minimizedTabs["tab-1"] && maximizedTabs["tab-1"]
                      ? "os-tab-maximized"
                      : ""
                  }`}
                >
                  <Tab
                    tabName="tab-1"
                    title="About Me"
                    activeZ={activeZ}
                    openTabs={openTabs}
                    isMinimized={minimizedTabs["tab-1"]}
                    isMaximized={maximizedTabs["tab-1"]}
                    bringToFront={bringToFront}
                    minimizeTab={minimizeTab}
                    toggleMaximizeTab={toggleMaximizeTab}
                    closeTab={closeTab}
                  >
                    <AboutMePage onOpenSocialTab={openSocialTab} />
                  </Tab>
                </div>

                {/* Tab 2 */}
                <div
                  key="tab-2"
                  style={{ zIndex: activeZ["tab-2"] ?? 2 }}
                  onMouseDown={() => bringToFront("tab-2")}
                  className={`${
                    openTabs["tab-2"] && !minimizedTabs["tab-2"]
                      ? "pointer-events-auto"
                      : "pointer-events-none"
                  } ${
                    openTabs["tab-2"] && !minimizedTabs["tab-2"] && maximizedTabs["tab-2"]
                      ? "os-tab-maximized"
                      : ""
                  }`}
                >
                  <Tab
                    tabName="tab-2"
                    title="Projects"
                    activeZ={activeZ}
                    openTabs={openTabs}
                    isMinimized={minimizedTabs["tab-2"]}
                    isMaximized={maximizedTabs["tab-2"]}
                    bringToFront={bringToFront}
                    minimizeTab={minimizeTab}
                    toggleMaximizeTab={toggleMaximizeTab}
                    closeTab={closeTab}
                  >
                    <ProjectsPage />
                  </Tab>
                </div>

                {/* Tab 3 */}
                <div
                  key="tab-3"
                  style={{ zIndex: activeZ["tab-3"] ?? 2 }}
                  onMouseDown={() => bringToFront("tab-3")}
                  className={`${
                    openTabs["tab-3"] && !minimizedTabs["tab-3"]
                      ? "pointer-events-auto"
                      : "pointer-events-none"
                  } ${
                    openTabs["tab-3"] && !minimizedTabs["tab-3"] && maximizedTabs["tab-3"]
                      ? "os-tab-maximized"
                      : ""
                  }`}
                >
                  <Tab
                    tabName="tab-3"
                    title="Employment"
                    activeZ={activeZ}
                    openTabs={openTabs}
                    isMinimized={minimizedTabs["tab-3"]}
                    isMaximized={maximizedTabs["tab-3"]}
                    bringToFront={bringToFront}
                    minimizeTab={minimizeTab}
                    toggleMaximizeTab={toggleMaximizeTab}
                    closeTab={closeTab}
                  >
                    <EmploymentPage />
                  </Tab>
                </div>

                {/* Tab 4 */}
                <div
                  key="tab-4"
                  style={{ zIndex: activeZ["tab-4"] ?? 2 }}
                  onMouseDown={() => bringToFront("tab-4")}
                  className={`${
                    openTabs["tab-4"] && !minimizedTabs["tab-4"]
                      ? "pointer-events-auto"
                      : "pointer-events-none"
                  } ${
                    openTabs["tab-4"] && !minimizedTabs["tab-4"] && maximizedTabs["tab-4"]
                      ? "os-tab-maximized"
                      : ""
                  }`}
                >
                  <Tab
                    tabName="tab-4"
                    title="Education"
                    activeZ={activeZ}
                    openTabs={openTabs}
                    isMinimized={minimizedTabs["tab-4"]}
                    isMaximized={maximizedTabs["tab-4"]}
                    bringToFront={bringToFront}
                    minimizeTab={minimizeTab}
                    toggleMaximizeTab={toggleMaximizeTab}
                    closeTab={closeTab}
                  >
                    <EducationPage />
                  </Tab>
                </div>

                {/* Tab 5: Console */}
                <div
                  key="tab-5"
                  style={{ zIndex: activeZ["tab-5"] ?? 2 }}
                  onMouseDown={() => bringToFront("tab-5")}
                  className={`${
                    openTabs["tab-5"] && !minimizedTabs["tab-5"]
                      ? "pointer-events-auto"
                      : "pointer-events-none"
                  } ${
                    openTabs["tab-5"] && !minimizedTabs["tab-5"] && maximizedTabs["tab-5"]
                      ? "os-tab-maximized"
                      : ""
                  }`}
                >
                  <Tab
                    tabName="tab-5"
                    title="Console"
                    icon="/media/osScreen/consoleicon.png"
                    noPadding
                    activeZ={activeZ}
                    openTabs={openTabs}
                    isMinimized={minimizedTabs["tab-5"]}
                    isMaximized={maximizedTabs["tab-5"]}
                    bringToFront={bringToFront}
                    minimizeTab={minimizeTab}
                    toggleMaximizeTab={toggleMaximizeTab}
                    closeTab={closeTab}
                  >
                    <ConsolePage
                      isVisible={Boolean(openTabs["tab-5"]) && !minimizedTabs["tab-5"]}
                      onOpenTab={openTabWindow}
                      onOpenSocialTab={openSocialTab}
                      onSyncFileExplorer={syncFileExplorerFromConsole}
                      onOpenFileExplorer={openFileExplorerFromConsole}
                      onNavigate={navigateToRoute}
                      onFocusWindow={() => bringToFront("tab-5")}
                      onClose={() => closeTab("tab-5")}
                      scamsDisabled={scamsDisabled}
                      onSetScamsDisabled={setScamsDisabled}
                      adamModeEnabled={adamModeEnabled}
                      onEnableAdamMode={() => setAdamModeEnabled(true)}
                      onTriggerTempleMode={triggerTempleMode}
                    />
                  </Tab>
                </div>

                {/* Tab 6: Record Player */}
                <div
                  key="tab-6"
                  style={{ zIndex: activeZ["tab-6"] ?? 2 }}
                  onMouseDown={() => bringToFront("tab-6")}
                  className={`${
                    openTabs["tab-6"] && !minimizedTabs["tab-6"]
                      ? "pointer-events-auto"
                      : "pointer-events-none"
                  } ${
                    openTabs["tab-6"] && !minimizedTabs["tab-6"] && maximizedTabs["tab-6"]
                      ? "os-tab-maximized"
                      : ""
                  }`}
                >
                  <Tab
                    tabName="tab-6"
                    title="Record Player"
                    icon="/media/osScreen/recordplayericon.png"
                    noPadding
                    allowOverflow
                    activeZ={activeZ}
                    openTabs={openTabs}
                    isMinimized={minimizedTabs["tab-6"]}
                    isMaximized={maximizedTabs["tab-6"]}
                    bringToFront={bringToFront}
                    minimizeTab={minimizeTab}
                    toggleMaximizeTab={toggleMaximizeTab}
                    closeTab={closeTab}
                  >
                    <RecordPlayerPage
                      isOpen={Boolean(openTabs["tab-6"])}
                      isPoweredOff={isPoweredOff}
                      isBooting={isBooting || holdStartup}
                      isZoomedOut={isZoomedOut}
                      isMaximized={Boolean(maximizedTabs["tab-6"])}
                      isHiddenMusicUnlocked={isHiddenMusicUnlocked}
                      hiddenTracks={hiddenTracks}
                      onFocusWindow={() => bringToFront("tab-6")}
                      onControlsCollapsedChange={handleRecordPlayerControlsCollapseChange}
                    />
                  </Tab>
                </div>

                {/* Tab 7: Notes */}
                <div
                  key="tab-7"
                  style={{ zIndex: activeZ["tab-7"] ?? 2 }}
                  onMouseDown={() => bringToFront("tab-7")}
                  className={`${
                    openTabs["tab-7"] && !minimizedTabs["tab-7"]
                      ? "pointer-events-auto"
                      : "pointer-events-none"
                  } ${
                    openTabs["tab-7"] && !minimizedTabs["tab-7"] && maximizedTabs["tab-7"]
                      ? "os-tab-maximized"
                      : ""
                  }`}
                >
                  <Tab
                    tabName="tab-7"
                    title="Notes"
                    icon="/media/osScreen/notesicon.png"
                    noPadding
                    activeZ={activeZ}
                    openTabs={openTabs}
                    isMinimized={minimizedTabs["tab-7"]}
                    isMaximized={maximizedTabs["tab-7"]}
                    bringToFront={bringToFront}
                    minimizeTab={minimizeTab}
                    toggleMaximizeTab={toggleMaximizeTab}
                    closeTab={closeTab}
                  >
                    <NotesPage isOpen={Boolean(openTabs["tab-7"])} />
                  </Tab>
                </div>

                {/* Tab 8: Recycle Bin */}
                <div
                  key="tab-8"
                  style={{ zIndex: activeZ["tab-8"] ?? 2 }}
                  onMouseDown={() => bringToFront("tab-8")}
                  className={`${
                    openTabs["tab-8"] && !minimizedTabs["tab-8"]
                      ? "pointer-events-auto"
                      : "pointer-events-none"
                  } ${
                    openTabs["tab-8"] && !minimizedTabs["tab-8"] && maximizedTabs["tab-8"]
                      ? "os-tab-maximized"
                      : ""
                  }`}
                >
                  <Tab
                    tabName="tab-8"
                    title="Recycle Bin"
                    icon="/media/osScreen/recyclebinicon.png"
                    noPadding
                    activeZ={activeZ}
                    openTabs={openTabs}
                    isMinimized={minimizedTabs["tab-8"]}
                    isMaximized={maximizedTabs["tab-8"]}
                    bringToFront={bringToFront}
                    minimizeTab={minimizeTab}
                    toggleMaximizeTab={toggleMaximizeTab}
                    closeTab={closeTab}
                  >
                    <FileExplorer
                      root={RECYCLE_BIN_DIRECTORY}
                      isOpen={Boolean(openTabs["tab-8"])}
                      externalNav={fileExplorerNavs["tab-8"] ?? null}
                      onOpenTab={openTabWindow}
                      onNavigate={navigateToRoute}
                      onExpandPreview={setExpandedPreviewFile}
                    />
                  </Tab>
                </div>

                {/* Tab 9: Reviews */}
                <div
                  key="tab-9"
                  style={{ zIndex: activeZ["tab-9"] ?? 2 }}
                  onMouseDown={() => bringToFront("tab-9")}
                  className={`${
                    openTabs["tab-9"] && !minimizedTabs["tab-9"]
                      ? "pointer-events-auto"
                      : "pointer-events-none"
                  } ${
                    openTabs["tab-9"] && !minimizedTabs["tab-9"] && maximizedTabs["tab-9"]
                      ? "os-tab-maximized"
                      : ""
                  }`}
                >
                  <Tab
                    tabName="tab-9"
                    title="Reviews"
                    icon="/media/osScreen/reviewsicon.png"
                    activeZ={activeZ}
                    openTabs={openTabs}
                    isMinimized={minimizedTabs["tab-9"]}
                    isMaximized={maximizedTabs["tab-9"]}
                    bringToFront={bringToFront}
                    minimizeTab={minimizeTab}
                    toggleMaximizeTab={toggleMaximizeTab}
                    closeTab={closeTab}
                  >
                    <ReviewsPage isOpen={Boolean(openTabs["tab-9"])} />
                  </Tab>
                </div>

                {/* Tab 10: Games */}
                <div
                  key="tab-10"
                  style={{ zIndex: activeZ["tab-10"] ?? 2 }}
                  onMouseDown={() => bringToFront("tab-10")}
                  className={`${
                    openTabs["tab-10"] && !minimizedTabs["tab-10"]
                      ? "pointer-events-auto"
                      : "pointer-events-none"
                  } ${
                    openTabs["tab-10"] && !minimizedTabs["tab-10"] && maximizedTabs["tab-10"]
                      ? "os-tab-maximized"
                      : ""
                  }`}
                >
                  <Tab
                    tabName="tab-10"
                    title="Games"
                    icon="/media/osScreen/folderIcon.png"
                    noPadding
                    activeZ={activeZ}
                    openTabs={openTabs}
                    isMinimized={minimizedTabs["tab-10"]}
                    isMaximized={maximizedTabs["tab-10"]}
                    bringToFront={bringToFront}
                    minimizeTab={minimizeTab}
                    toggleMaximizeTab={toggleMaximizeTab}
                    closeTab={closeTab}
                  >
                    <FileExplorer
                      root={gamesDirectory}
                      isOpen={Boolean(openTabs["tab-10"])}
                      externalNav={fileExplorerNavs["tab-10"] ?? null}
                      onOpenTab={openTabWindow}
                      onNavigate={navigateToRoute}
                      onExpandPreview={setExpandedPreviewFile}
                    />
                  </Tab>
                </div>

                {/* Tab 11: MichaelAi Chat */}
                <div
                  key="tab-11"
                  style={{ zIndex: activeZ["tab-11"] ?? 2 }}
                  onMouseDown={() => bringToFront("tab-11")}
                  className={`${
                    openTabs["tab-11"] && !minimizedTabs["tab-11"]
                      ? "pointer-events-auto"
                      : "pointer-events-none"
                  } ${
                    openTabs["tab-11"] && !minimizedTabs["tab-11"] && maximizedTabs["tab-11"]
                      ? "os-tab-maximized"
                      : ""
                  }`}
                >
                  <Tab
                    tabName="tab-11"
                    title="MichaelAi Chat"
                    icon="/media/osScreen/michaelfacetmp.png"
                    isRoundIcon
                    noPadding
                    activeZ={activeZ}
                    openTabs={openTabs}
                    isMinimized={minimizedTabs["tab-11"]}
                    isMaximized={maximizedTabs["tab-11"]}
                    bringToFront={bringToFront}
                    minimizeTab={minimizeTab}
                    toggleMaximizeTab={toggleMaximizeTab}
                    closeTab={closeTab}
                  >
                    <MichaelAiChat />
                  </Tab>
                </div>

                {/* Tab 12: Travel Logs */}
                <div
                  key="tab-12"
                  style={{ zIndex: activeZ["tab-12"] ?? 2 }}
                  onMouseDown={() => bringToFront("tab-12")}
                  className={`${
                    openTabs["tab-12"] && !minimizedTabs["tab-12"]
                      ? "pointer-events-auto"
                      : "pointer-events-none"
                  } ${
                    openTabs["tab-12"] && !minimizedTabs["tab-12"] && maximizedTabs["tab-12"]
                      ? "os-tab-maximized"
                      : ""
                  }`}
                >
                  <Tab
                    tabName="tab-12"
                    title="Travel Logs"
                    icon="/media/osScreen/travellogsicon.svg"
                    noPadding
                    activeZ={activeZ}
                    openTabs={openTabs}
                    isMinimized={minimizedTabs["tab-12"]}
                    isMaximized={maximizedTabs["tab-12"]}
                    bringToFront={bringToFront}
                    minimizeTab={minimizeTab}
                    toggleMaximizeTab={toggleMaximizeTab}
                    closeTab={closeTab}
                  >
                    <TravelLogsPage onFocusWindow={() => bringToFront("tab-12")} />
                  </Tab>
                </div>

                {/* Embedded Game Tabs */}
                {OS_GAMES.map((game) => {
                  const isVisible = Boolean(openTabs[game.tabId]) && !minimizedTabs[game.tabId];
                    return (
                    <div
                      key={game.tabId}
                      style={{ zIndex: activeZ[game.tabId] ?? 2 }}
                      onMouseDown={() => bringToFront(game.tabId)}
                      className={`${
                        isVisible ? "pointer-events-auto" : "pointer-events-none"
                      } ${isVisible && maximizedTabs[game.tabId] ? "os-tab-maximized" : ""}`}
                    >
                      <Tab
                        tabName={game.tabId}
                        title={game.title}
                        icon={game.icon}
                        noPadding
                        activeZ={activeZ}
                        openTabs={openTabs}
                        isMinimized={minimizedTabs[game.tabId]}
                        isMaximized={maximizedTabs[game.tabId]}
                        bringToFront={bringToFront}
                        minimizeTab={minimizeTab}
                        toggleMaximizeTab={toggleMaximizeTab}
                        closeTab={closeTab}
                      >
                        {openTabs[game.tabId] ? (
                          <GameEmbed
                            game={game}
                            isInteracting={isInteractingTab}
                            isPoweredOff={isPoweredOff}
                            onFocusWindow={() => bringToFront(game.tabId)}
                          />
                        ) : null}
                      </Tab>
                    </div>
                  );
                })}

                {/* Embedded Social Media Tabs */}
                {SOCIAL_TABS.map(({ id, platform }) => {
                  const meta = TABS_META[id];
                  const isVisible = Boolean(openTabs[id]) && !minimizedTabs[id];
                    return (
                    <div
                      key={id}
                      style={{ zIndex: activeZ[id] ?? 2 }}
                      onMouseDown={() => bringToFront(id)}
                      className={`${
                        isVisible ? "pointer-events-auto" : "pointer-events-none"
                      } ${isVisible && maximizedTabs[id] ? "os-tab-maximized" : ""}`}
                    >
                      <Tab
                        tabName={id}
                        title={meta.title}
                        icon={meta.icon}
                        isRoundIcon={meta.isRoundBadge}
                        noPadding
                        activeZ={activeZ}
                        openTabs={openTabs}
                        isMinimized={minimizedTabs[id]}
                        isMaximized={maximizedTabs[id]}
                        bringToFront={bringToFront}
                        minimizeTab={minimizeTab}
                        toggleMaximizeTab={toggleMaximizeTab}
                        closeTab={closeTab}
                      >
                        {openTabs[id] ? (
                          <SocialEmbed platform={platform} isInteracting={isInteractingTab} />
                        ) : null}
                      </Tab>
                    </div>
                  );
                })}
              </ReactGridLayout>
              <ScamPopups
                isActive={!holdStartup && !isBooting && !isPoweredOff && welcomeStage === "done" && !scamsDisabled}
                isPaused={
                  isInteractionDisabled ||
                  isGuitarGameActive ||
                  OS_GAMES.some(
                    (game) => Boolean(openTabs[game.tabId]) && !minimizedTabs[game.tabId]
                  )
                }
                onOpenTab={openTabWindow}
                allocateNextZ={allocateNextZ}
                overlayPortalTarget={screenEl}
              />
            </div>
          </>
        )}
      </div>
      <Dock
        onMatrixEscape={onMatrixEscape}
        dockItems={dockItems}
        onSelectTab={restoreTabFromDock}
        onOpenSocialTab={openSocialTab}
        onZoomOutStart={triggerZoomOutSnow}
        isZoomedOut={isZoomedOut}
      />
      {!isPoweredOff && foundMusicPopupId !== null && (
        <div
          key={foundMusicPopupId}
          aria-live="polite"
          style={{
            textShadow:
              "-2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 2px 2px 0 #000, 0 4px 0 #000",
          }}
          className="tree-found-music-pop font-pixel pointer-events-none select-none absolute left-[69%] top-[73%] z-[7000] text-[#fde047] text-[13px] sm:text-[16px] tracking-wider whitespace-nowrap"
        >
          Found Music!
        </div>
      )}
      {!isPoweredOff && expandedPreviewFile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={expandedPreviewFile.name}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => setExpandedPreviewFile(null)}
          className="absolute inset-0 z-[8500] bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-[4%]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-[88%] h-[86%] max-w-[960px] bg-[#d4d0c8] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] shadow-[6px_10px_30px_rgba(0,0,0,0.65)] flex flex-col overflow-hidden"
          >
            <div className="bg-[#1e3a8a] text-white px-3 py-1.5 flex items-center justify-between gap-3 shrink-0">
              <span className="text-[12px] font-bold truncate">
                {expandedPreviewFile.name}
              </span>
              <button
                type="button"
                onClick={() => setExpandedPreviewFile(null)}
                className="px-2.5 py-0.5 text-[11px] font-bold bg-[#d4d0c8] text-[#111827] border-2 border-t-white border-l-white border-r-[#808080] border-b-[#808080] hover:bg-[#dedad2] cursor-pointer shrink-0"
              >
                Close
              </button>
            </div>
            <div className="flex-1 min-h-0 p-3 bg-[#111827] flex items-center justify-center overflow-hidden">
              <img
                src={expandedPreviewFile.src}
                alt={expandedPreviewFile.name}
                draggable={false}
                className="w-full h-full object-contain select-none"
              />
            </div>
          </div>
        </div>
      )}
      {!isPoweredOff && (welcomeStage === "showing" || welcomeStage === "fading-out") && (
        <WelcomePopup
          isFadingOut={welcomeStage === "fading-out"}
          onChooseMain={handleWelcomeMainSite}
          onChooseProfessional={handleWelcomeProfessionalSite}
        />
      )}
        </>
      )}
      {!isPoweredOff &&
        !holdStartup &&
        (bootMode === "temple" ? (
          <TempleBootScreen
            key={`${bootCycle}-${localBootCycle}-temple`}
            onBootActiveChange={setIsBooting}
            hideGlobalCursor={!isZoomedOut}
            isZoomedOut={isZoomedOut}
          />
        ) : (
          <BootScreen
            key={`${bootCycle}-${localBootCycle}-mtos`}
            onBootActiveChange={setIsBooting}
            hideGlobalCursor={!isZoomedOut}
            isZoomedOut={isZoomedOut}
          />
        ))}
      <div
        ref={cursorRef}
        aria-hidden="true"
        style={{ opacity: 0, willChange: "transform" }}
        className="pointer-events-none select-none absolute top-0 left-0 z-[9999] w-7 h-7"
      >
        {isTempleMode ? (
          <TempleCursor variant="arrow" />
        ) : (
          <img
            src="/media/osScreen/windowsXpCursor.png"
            alt=""
            className="w-full h-full [image-rendering:pixelated]"
          />
        )}
      </div>
      <div
        ref={pointerCursorRef}
        aria-hidden="true"
        style={{ opacity: 0, willChange: "transform" }}
        className="pointer-events-none select-none absolute top-0 left-0 z-[9999] w-7 h-7"
      >
        {isTempleMode ? (
          <TempleCursor variant="pointer" />
        ) : (
          <img
            src="/media/osScreen/windowsXpCursorPoint.png"
            alt=""
            className="w-full h-full [image-rendering:pixelated]"
          />
        )}
      </div>
      <MichaelAi
        isVisible={!holdStartup && !isBooting && !isPoweredOff && welcomeStage === "done"}
        isInteractionDisabled={isInteractionDisabled}
        isChatOpen={Boolean(openTabs["tab-11"]) && !minimizedTabs["tab-11"]}
        isTempleMode={isTempleMode}
        onOpenChat={() => openTabWindow("tab-11", true)}
      />
      <TvSnow phase={tvSnowPhase} />
      <div
        aria-hidden="true"
        data-zoomed-out={isZoomedOut ? "true" : "false"}
        className="os-crt-overlay pointer-events-none select-none absolute inset-0 z-[9999] overflow-hidden"
      >
        <div className="os-crt-scanlines absolute inset-0" />
        <div className="os-crt-vignette absolute inset-0" />
      </div>
    </div>
  );
}