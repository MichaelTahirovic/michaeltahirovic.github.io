"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Tab from "./components/tab";
import BootScreen from "./components/bootScreen";
import Dock, { type DockTabItem } from "./dock";
import AppIcon from "./components/appIcon";
import ReactGridLayout, { getCompactor, setTransform, useContainerWidth, type Layout } from "react-grid-layout";
import { gridBounds, minMaxSize, type LayoutConstraint, type LayoutItem } from "react-grid-layout/core";
import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";
import AboutMePage from "@/app/_computerScreen/tabs/aboutMe";
import ProjectsPage from "@/app/_computerScreen/tabs/projects";
import EmploymentPage from "@/app/_computerScreen/tabs/employment";
import EducationPage from "@/app/_computerScreen/tabs/education";

// 1. Icon Grid Compactor: strict layout, no overlap, snaps back on collision
const iconCompactor = getCompactor(null, false, true);

// 2. Tab Grid Compactor: fluid, allows free overlap, tabs don't push each other
const tabCompactor = getCompactor(null, true, false);

const ICON_CELL_WIDTH = 100;
const FLUID_STEP = 20;

const APP_INIT_LAYOUT: Layout = [
  { i: "a", x: 0, y: 0, w: 1, h: 1, isResizable: false, isBounded: true },
  { i: "b", x: 0, y: 1, w: 1, h: 1, isResizable: false, isBounded: true },
  { i: "c", x: 0, y: 2, w: 1, h: 1, isResizable: false, isBounded: true },
  { i: "d", x: 0, y: 3, w: 1, h: 1, isResizable: false, isBounded: true },
];

const clampIconsToGrid = (layout: Layout, maxCols: number, maxRows: number): Layout => {
  const cols = Math.max(1, maxCols);
  const rows = Math.max(1, maxRows);
  const occupied = new Set<string>();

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

const TABS_META: Record<string, { title: string; icon: string }> = {
  "tab-1": { title: "About Me", icon: "/media/folderIcon.png" },
  "tab-2": { title: "Projects", icon: "/media/folderIcon.png" },
  "tab-3": { title: "Employment", icon: "/media/folderIcon.png" },
  "tab-4": { title: "Education", icon: "/media/folderIcon.png" },
};

const TABS_INIT_LAYOUT: Layout = [
  { i: "tab-1", x: 10, y: 1, w: 50, h: 20, minW: 12, minH: 8, isBounded: true },
  { i: "tab-2", x: 10, y: 1, w: 50, h: 20, minW: 12, minH: 8, isBounded: true },
  { i: "tab-3", x: 10, y: 1, w: 50, h: 20, minW: 12, minH: 8, isBounded: true },
  { i: "tab-4", x: 10, y: 1, w: 50, h: 20, minW: 12, minH: 8, isBounded: true },
];

const toZoomedOutItem = (item: LayoutItem, containerWidth: number): LayoutItem => {
  const targetCols = Math.max(12, Math.floor((containerWidth * 0.53) / FLUID_STEP));
  const minW = item.minW ?? 12;
  const minH = item.minH ?? 8;
  const newW = Math.min(targetCols, Math.max(minW, Math.round(item.w * 0.65)));
  const newH = Math.max(minH, Math.round(item.h * 0.7));
  const maxX = Math.max(0, targetCols - newW);
  const newX = Math.min(Math.max(0, Math.round(item.x * 0.35)), maxX);
  const newY = Math.max(0, Math.round(item.y * 0.5));
  return { ...item, x: newX, y: newY, w: newW, h: newH };
};

export default function OsScreen({
  onMatrixEscape,
  zoomScale = 1,
  isZoomedOut = false,
}: {
  onMatrixEscape?: () => void;
  zoomScale?: number;
  isZoomedOut?: boolean;
}) {
  const { width, containerRef, mounted } = useContainerWidth();
  const positionStrategy = useMemo(
    () => ({
      type: "transform" as const,
      scale: zoomScale,
      calcStyle: setTransform,
    }),
    [zoomScale]
  );
  const screenRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLImageElement>(null);
  const pointerCursorRef = useRef<HTMLImageElement>(null);

  const updateCursorPosition = (e: React.MouseEvent<HTMLDivElement>) => {
    const screen = screenRef.current;
    const cursor = cursorRef.current;
    const pointerCursor = pointerCursorRef.current;
    if (!screen || !cursor || !pointerCursor) return;

    const rect = screen.getBoundingClientRect();
    const scaleX = rect.width / screen.offsetWidth || 1;
    const scaleY = rect.height / screen.offsetHeight || 1;
    const x = (e.clientX - rect.left) / scaleX;
    const y = (e.clientY - rect.top) / scaleY;

    const target = e.target as HTMLElement | null;
    const isPointer = Boolean(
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

  // Desktop icon grid sizing (~100px cells)
  const iconCols = Math.max(1, Math.floor(width / ICON_CELL_WIDTH));

  // Fluid window/tab grid sizing (~20px small step for smooth, free placement)
  const fluidCols = Math.max(1, Math.floor(width / FLUID_STEP));

  // Layer 1: App icon layout
  const [appLayout, setAppLayout] = useState<Layout>(APP_INIT_LAYOUT);
  const savedZoomedInAppLayoutRef = useRef<Layout | null>(null);

  // Limit height of container such that icons can't go behind dock
  const [ containerHeight, setContainerHeight ] = useState(0);
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () =>
      setContainerHeight(el.clientHeight);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [containerRef]);
  const iconMaxRows = containerHeight > 0 ? Math.max(1, Math.floor((containerHeight - 10) / 110)) : 6;


  const iconConstraints = useMemo<LayoutConstraint[]>(() => {
    const maxX = Math.max(0, iconCols - 1);
    const maxY = Math.max(0, iconMaxRows - 1);

    const keepIconsInScreen: LayoutConstraint = {
      name: "keepIconsInScreen",
      constrainPosition(_item, x, y) {
        return {
          x: Math.min(Math.max(0, x), maxX),
          y: Math.min(Math.max(0, y), maxY),
        };
      },
    };

    return [gridBounds, minMaxSize, keepIconsInScreen];
  }, [iconCols, iconMaxRows]);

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

  useEffect(() => {
    if (prevZoomedOutRef.current === isZoomedOut) return;
    prevZoomedOutRef.current = isZoomedOut;

    if (isZoomedOut) {
      setTabsLayout((current) => {
        savedZoomedInLayoutRef.current = current;
        return current.map((item) => toZoomedOutItem(item, width));
      });
      setAppLayout((current) => {
        savedZoomedInAppLayoutRef.current = current;
        const targetIconCols = Math.max(1, Math.floor((width * 0.53) / ICON_CELL_WIDTH));
        const targetIconRows = Math.max(
          1,
          Math.floor(((containerHeight > 0 ? containerHeight * 0.68 : 400) - 10) / 110)
        );
        return clampIconsToGrid(current, targetIconCols, targetIconRows);
      });
    } else {
      if (savedZoomedInLayoutRef.current) {
        setTabsLayout(savedZoomedInLayoutRef.current);
      }
      if (savedZoomedInAppLayoutRef.current) {
        setAppLayout(savedZoomedInAppLayoutRef.current);
      }
    }
  }, [isZoomedOut, width, containerHeight]);

  useEffect(() => {
    if (!isZoomedOut) return;
    setAppLayout((current) => {
      const clamped = clampIconsToGrid(current, iconCols, iconMaxRows);
      const changed = clamped.some(
        (item, idx) => item.x !== current[idx]?.x || item.y !== current[idx]?.y
      );
      return changed ? clamped : current;
    });
  }, [isZoomedOut, iconCols, iconMaxRows]);

  // Track visibility, minimized, and maximized states of each tab window
  const [openTabs, setOpenTabs] = useState<Record<string, boolean>>({
    'tab-1': false,
    'tab-2': false,
    'tab-3': false,
    'tab-4': false,
  });
  const [minimizedTabs, setMinimizedTabs] = useState<Record<string, boolean>>({
    'tab-1': false,
    'tab-2': false,
    'tab-3': false,
    'tab-4': false,
  });
  const [maximizedTabs, setMaximizedTabs] = useState<Record<string, boolean>>({
    'tab-1': false,
    'tab-2': false,
    'tab-3': false,
    'tab-4': false,
  });
  const [dockOrder, setDockOrder] = useState<string[]>([]);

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
  });

  // Bring tab to front of all other tabs when clicked on
  const [topZ, setTopZ] = useState(5);
  const bringToFront = (id: string) => {
    setTopZ((prev) => {
      const next = prev + 1;
      setActiveZ((current) => ({ ...current, [id]: next }));
      return next;
    });
  };

  // Open the tab when the corresponding icon is clicked and reset it to its default position
  const didDragIconRef = useRef(false);
  const openAppFromIcon = (tabId: string) => {
    if (didDragIconRef.current) return;
    setOpenTabs((prev) => ({ ...prev, [tabId]: true }));
    setMinimizedTabs((prev) => ({ ...prev, [tabId]: false }));
    setMaximizedTabs((prev) => ({ ...prev, [tabId]: false }));
    setDockOrder((prev) => (prev.includes(tabId) ? prev : [...prev, tabId]));

    const defaultItem = TABS_INIT_LAYOUT.find((item) => item.i === tabId);
    if (defaultItem) {
      const resetItem = isZoomedOut ? toZoomedOutItem(defaultItem, width) : defaultItem;
      setTabsLayout((current) =>
        current.map((item) => (item.i === tabId ? { ...item, ...resetItem } : item))
      );
      if (savedZoomedInLayoutRef.current) {
        savedZoomedInLayoutRef.current = savedZoomedInLayoutRef.current.map((item) =>
          item.i === tabId ? { ...item, ...defaultItem } : item
        );
      }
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
    setOpenTabs((prev) => ({ ...prev, [tabId]: false }));
    setMinimizedTabs((prev) => ({ ...prev, [tabId]: false }));
    setMaximizedTabs((prev) => ({ ...prev, [tabId]: false }));
    setDockOrder((prev) => prev.filter((id) => id !== tabId));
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
        isMinimized: Boolean(minimizedTabs[id]),
        isFocused: id === focusedId,
      }));
  }, [dockOrder, openTabs, minimizedTabs, activeZ]);

  return (
    <div
      ref={screenRef}
      onMouseMove={updateCursorPosition}
      onMouseEnter={updateCursorPosition}
      onMouseLeave={hideCursor}
      className="os-custom-cursor os-font-tahoma relative flex flex-col flex-1 w-full h-full bg-green-100 overflow-hidden select-none"
    >
      <img src="/media/pixel-background.png" className="[image-rendering:pixelated] absolute w-full h-full" />
      <div ref={containerRef} className="relative w-full mb-20 flex-1 overflow-hidden">
        {mounted && (
          <>
            {/* ================= LAYER 1: APP ICONS GRID ================= */}
            <div className="absolute inset-0 z-0">
              <ReactGridLayout
                layout={appLayout}
                onLayoutChange={(newLayout) => setAppLayout(newLayout)}
                width={width}
                compactor={iconCompactor}
                positionStrategy={positionStrategy}
                constraints={iconConstraints}
                gridConfig={{ cols: iconCols, rowHeight: 100, maxRows: iconMaxRows }}
                onDrag={() => {
                  didDragIconRef.current = true;
                }}
                onDragStop={() => {
                  if (didDragIconRef.current) {
                    setTimeout(() => {
                      didDragIconRef.current = false;
                    }, 0);
                  }
                }}
              >
                <div key="a">
                  <AppIcon
                    onAction={() => openAppFromIcon("tab-1")}
                    source="/media/folderIcon.png"
                    appName="About Me"
                  />
                </div>
                <div key="b">
                  <AppIcon
                    onAction={() => openAppFromIcon("tab-2")}
                    source="/media/folderIcon.png"
                    appName="Projects"
                  />
                </div>
                <div key="c">
                  <AppIcon
                    onAction={() => {openAppFromIcon("tab-3")}}
                    source="/media/folderIcon.png"
                    appName="Employment"
                  />
                </div> {/* "code=good" -Wyatt White */}
                <div key="d">
                  <AppIcon
                    onAction={() => {openAppFromIcon("tab-4")}}
                    source="/media/folderIcon.png"
                    appName="Education"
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
                  if (newItem) bringToFront(newItem.i);
                }}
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
                    <AboutMePage />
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
              </ReactGridLayout>
            </div>
          </>
        )}
      </div>
      <Dock
        onMatrixEscape={onMatrixEscape}
        dockItems={dockItems}
        onSelectTab={restoreTabFromDock}
      />
      <BootScreen />
      <img
        ref={cursorRef}
        src="/media/windowsXpCursor.png"
        alt=""
        aria-hidden="true"
        style={{ opacity: 0, willChange: "transform" }}
        className="pointer-events-none select-none absolute top-0 left-0 z-[9999] w-7 h-7 [image-rendering:pixelated]"
      />
      <img
        ref={pointerCursorRef}
        src="/media/windowsXpCursorPoint.png"
        alt=""
        aria-hidden="true"
        style={{ opacity: 0, willChange: "transform" }}
        className="pointer-events-none select-none absolute top-0 left-0 z-[9999] w-7 h-7 [image-rendering:pixelated]"
      />
    </div>
  );
}