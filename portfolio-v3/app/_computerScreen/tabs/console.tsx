"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  getGamesDirectory,
  RECYCLE_BIN_DIRECTORY,
  type FileExplorerDirectory,
  type FileExplorerEntry,
} from "@/app/_computerScreen/tabs/fileExplorer";
import { triggerMichaelAiEvent } from "@/app/_computerScreen/utils/michaelAiStore";
import {
  buildShareLink,
  parseConsoleShareArgs,
} from "@/app/_shareLink/shareLink";
import { useDestruction } from "@/app/deskComponents/destructionMode";

interface ConsoleProps {
  isVisible: boolean;
  onOpenTab: (tabId: string) => void;
  onOpenSocialTab: (tabId: string) => void;
  onSyncFileExplorer?: (tabId: string, pathIds: string[]) => void;
  onOpenFileExplorer?: (
    tabId: string,
    pathIds: string[],
    previewFileId?: string | null
  ) => void;
  onNavigate: (href: string) => void;
  onFocusWindow: () => void;
  onClose: () => void;
  scamsDisabled?: boolean;
  onSetScamsDisabled?: (disabled: boolean) => void;
  adamModeEnabled?: boolean;
  onEnableAdamMode?: () => void;
  isTempleMode?: boolean;
  onTriggerTempleMode?: () => void;
  onExitTempleMode?: () => void;
}

type LineKind = "system" | "command" | "output" | "success" | "info" | "error" | "link";

interface TerminalLine {
  id: number;
  kind: LineKind;
  text: string;
  copyValue?: string;
}

interface AppEntry {
  name: string;
  aliases: string[];
  kind: "Desktop App" | "Tray App" | "Web Route";
  description: string;
  action:
    | { type: "tab"; tabId: string }
    | { type: "social"; tabId: string }
    | { type: "route"; href: string }
    | { type: "self" };
}

const DESKTOP_PATH = "C:\\MTOS\\Desktop";

interface DesktopDirectoryRoot {
  tabId: string;
  aliases: string[];
  directory: FileExplorerDirectory;
}

const BASE_DESKTOP_DIRECTORIES: readonly DesktopDirectoryRoot[] = [
  {
    tabId: "tab-8",
    aliases: ["recycle bin", "recycle", "trash", "bin", "tab-8"],
    directory: RECYCLE_BIN_DIRECTORY,
  },
];

const INITIAL_LINES: Omit<TerminalLine, "id">[] = [
  { kind: "system", text: "MTOS Command Prompt [v.2004.9]" },
  { kind: "system", text: "(c) Michael Tahirovic Operating System. Type 'help' to list commands." },
  { kind: "output", text: "" },
];

const TEMPLE_INITIAL_LINES: Omit<TerminalLine, "id">[] = [
  { kind: "system", text: "Michael's Temple V5.4 Command Prompt" },
  { kind: "system", text: "(c) Michael's Temple V5.4 — Public Domain Operating System. Type 'help' to list commands." },
  { kind: "output", text: "" },
];

const APPS: readonly AppEntry[] = [
  {
    name: "About Me",
    aliases: ["about me", "aboutme", "about", "tab-1"],
    kind: "Desktop App",
    description: "Early-2000s pop-up bio, quick stats, and skills",
    action: { type: "tab", tabId: "tab-1" },
  },
  {
    name: "Projects",
    aliases: ["projects", "project", "tab-2"],
    kind: "Desktop App",
    description: "Interactive showcase of technical & homelab builds",
    action: { type: "tab", tabId: "tab-2" },
  },
  {
    name: "Employment",
    aliases: ["employment", "jobs", "experience", "work", "tab-3"],
    kind: "Desktop App",
    description: "Career roadmap across 2024–2026 roles",
    action: { type: "tab", tabId: "tab-3" },
  },
  {
    name: "Education",
    aliases: ["education", "school", "laurier", "wlu", "tab-4"],
    kind: "Desktop App",
    description: "Wilfrid Laurier University BBA / BSc CS & 48 courses",
    action: { type: "tab", tabId: "tab-4" },
  },
  {
    name: "Professional",
    aliases: ["professional", "portfolio", "pro", "/professional"],
    kind: "Web Route",
    description: "Formal editorial portfolio page (/professional)",
    action: { type: "route", href: "/professional" },
  },
  {
    name: "Console",
    aliases: ["console", "cmd", "terminal", "tab-5"],
    kind: "Desktop App",
    description: "Interactive MTOS command terminal",
    action: { type: "self" },
  },
  {
    name: "Record Player",
    aliases: ["record player", "recordplayer", "record", "music", "player", "turntable", "tab-6"],
    kind: "Desktop App",
    description: "Ambient vinyl turntable & music playlist shuffler",
    action: { type: "tab", tabId: "tab-6" },
  },
  {
    name: "Notes",
    aliases: ["notes", "note", "notepad", "note of the day", "tab-7"],
    kind: "Desktop App",
    description: "Note of the day",
    action: { type: "tab", tabId: "tab-7" },
  },
  {
    name: "Recycle Bin",
    aliases: ["recycle bin", "recycle", "trash", "bin", "tab-8"],
    kind: "Desktop App",
    description: "Deleted files & folders",
    action: { type: "tab", tabId: "tab-8" },
  },
  {
    name: "Reviews",
    aliases: ["reviews", "review", "guestbook", "stars", "tab-9"],
    kind: "Desktop App",
    description: "Global visitor reviews & 5-star guestbook",
    action: { type: "tab", tabId: "tab-9" },
  },
  {
    name: "Games",
    aliases: ["games", "game", "tab-10"],
    kind: "Desktop App",
    description: "Playable embedded games folder",
    action: { type: "tab", tabId: "tab-10" },
  },
  {
    name: "Travel Logs",
    aliases: ["travel logs", "travellogs", "travel", "globe", "map", "tab-12"],
    kind: "Desktop App",
    description: "Interactive 3D travel globe & destination blog",
    action: { type: "tab", tabId: "tab-12" },
  },
  {
    name: "Instagram",
    aliases: ["instagram", "ig", "tab-instagram"],
    kind: "Tray App",
    description: "Photography feed (@sturdyphotos)",
    action: { type: "social", tabId: "tab-instagram" },
  },
  {
    name: "LinkedIn",
    aliases: ["linkedin", "li", "tab-linkedin"],
    kind: "Tray App",
    description: "Professional profile (in/michaeltahirovic)",
    action: { type: "social", tabId: "tab-linkedin" },
  },
  {
    name: "GitHub",
    aliases: ["github", "gh", "tab-github"],
    kind: "Tray App",
    description: "Code repositories (@MichaelTahirovic)",
    action: { type: "social", tabId: "tab-github" },
  },
];

const COMMAND_NAMES = [
  "help",
  "ls",
  "dir",
  "cd",
  "echo",
  "clear",
  "cls",
  "open",
  "start",
  "whoami",
  "pwd",
  "date",
  "neofetch",
  "ver",
  "scams",
  "share",
  "exit",
] as const;

const normalizeToken = (value: string) =>
  value.trim().toLowerCase().replace(/^['"]|['"]$/g, "").replace(/\.exe$/i, "");

const findDesktopDirectory = (
  directories: readonly DesktopDirectoryRoot[],
  segment: string
): DesktopDirectoryRoot | undefined => {
  const normalized = normalizeToken(segment);
  if (!normalized) return undefined;
  return directories.find(
    (entry) =>
      entry.directory.name.toLowerCase() === normalized ||
      entry.directory.id.toLowerCase() === normalized ||
      entry.aliases.includes(normalized)
  );
};

const findChildEntry = (
  dir: FileExplorerDirectory,
  segment: string
): FileExplorerEntry | undefined => {
  const normalized = normalizeToken(segment);
  if (!normalized) return undefined;
  return dir.items.find(
    (item) =>
      item.name.toLowerCase() === normalized || item.id.toLowerCase() === normalized
  );
};

const findAppByName = (query: string): AppEntry | undefined => {
  const normalized = normalizeToken(query);
  if (!normalized) return undefined;
  return APPS.find(
    (app) =>
      app.name.toLowerCase() === normalized || app.aliases.includes(normalized)
  );
};

const LINE_STYLE: Record<LineKind, string> = {
  system: "text-[#38bdf8] font-bold",
  command: "text-[#f8fafc]",
  output: "text-[#d4d4d4]",
  success: "text-[#4ade80]",
  info: "text-[#facc15]",
  error: "text-[#f87171]",
  link: "text-[#38bdf8] underline decoration-[#38bdf8]/70 hover:text-[#7dd3fc] cursor-pointer text-left break-all",
};

const TEMPLE_LINE_STYLE: Record<LineKind, string> = {
  system: "text-[#0000aa] font-bold",
  command: "text-[#000000] font-bold",
  output: "text-[#000000]",
  success: "text-[#008800] font-bold",
  info: "text-[#aa5500] font-bold",
  error: "text-[#aa0000] font-bold",
  link: "text-[#0000aa] underline hover:text-[#0000ff] cursor-pointer text-left break-all",
};

export default function ConsolePage({
  isVisible,
  onOpenTab,
  onOpenSocialTab,
  onSyncFileExplorer,
  onOpenFileExplorer,
  onNavigate,
  onFocusWindow,
  onClose,
  scamsDisabled = false,
  onSetScamsDisabled,
  adamModeEnabled = false,
  onEnableAdamMode,
  isTempleMode = false,
  onTriggerTempleMode,
  onExitTempleMode,
}: ConsoleProps) {
  const { isHammerUnlocked, unlockHammer } = useDestruction();
  const desktopDirectories = useMemo<DesktopDirectoryRoot[]>(
    () => [
      ...BASE_DESKTOP_DIRECTORIES,
      {
        tabId: "tab-10",
        aliases: ["games", "game", "tab-10"],
        directory: getGamesDirectory(adamModeEnabled),
      },
    ],
    [adamModeEnabled]
  );
  const nextIdRef = useRef((isTempleMode ? TEMPLE_INITIAL_LINES : INITIAL_LINES).length + 1);
  const [lines, setLines] = useState<TerminalLine[]>(() =>
    (isTempleMode ? TEMPLE_INITIAL_LINES : INITIAL_LINES).map((line, index) => ({ ...line, id: index + 1 }))
  );
  const [dirStack, setDirStack] = useState<FileExplorerDirectory[]>([]);
  const [input, setInput] = useState("");
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [copiedLineId, setCopiedLineId] = useState<number | null>(null);

  const scrollEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, []);

  const handleCopyLine = (lineId: number, value: string) => {
    const finish = () => {
      setCopiedLineId(lineId);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        copyTimerRef.current = null;
        setCopiedLineId(null);
      }, 1800);
    };

    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(value)
        .then(finish)
        .catch(() => {
          try {
            const ta = document.createElement("textarea");
            ta.value = value;
            ta.setAttribute("readonly", "");
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            document.body.removeChild(ta);
            finish();
          } catch {
            // Ignore copy errors
          }
        });
      return;
    }

    try {
      const ta = document.createElement("textarea");
      ta.value = value;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      finish();
    } catch {
      // Ignore copy errors
    }
  };

  const currentDir = dirStack[dirStack.length - 1] ?? null;
  const activeRootEntry =
    dirStack.length > 0
      ? desktopDirectories.find((d) => d.directory.id === dirStack[0].id) ?? null
      : null;
  const currentPath = isTempleMode
    ? dirStack.length === 0
      ? "C:/Home/Desktop"
      : `C:/Home/Desktop/${dirStack.map((d) => d.name).join("/")}`
    : dirStack.length === 0
    ? DESKTOP_PATH
    : `${DESKTOP_PATH}\\${dirStack.map((d) => d.name).join("\\")}`;
  const promptPrefix = `${currentPath}>`;

  useEffect(() => {
    if (isVisible) {
      inputRef.current?.focus();
    }
  }, [isVisible]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ block: "end" });
  }, [lines]);

  const appendLines = (entries: Omit<TerminalLine, "id">[]) => {
    setLines((prev) => [
      ...prev,
      ...entries.map((entry) => ({ ...entry, id: nextIdRef.current++ })),
    ]);
  };

  const launchApp = (app: AppEntry): Omit<TerminalLine, "id">[] => {
    if (app.action.type === "tab") {
      onOpenTab(app.action.tabId);
      return [{ kind: "success", text: `Launching ${app.name}...` }];
    }
    if (app.action.type === "social") {
      onOpenSocialTab(app.action.tabId);
      return [{ kind: "success", text: `Opening ${app.name}...` }];
    }
    if (app.action.type === "route") {
      onNavigate(app.action.href);
      return [{ kind: "success", text: `Redirecting to ${app.action.href}...` }];
    }
    return [{ kind: "info", text: "Console is already running in this window." }];
  };

  const openDirectoryEntry = (
    entry: FileExplorerEntry,
    rootEntry: DesktopDirectoryRoot,
    subPathIds: string[]
  ): Omit<TerminalLine, "id">[] => {
    if (entry.kind === "file") {
      if (onOpenFileExplorer) {
        onOpenFileExplorer(rootEntry.tabId, subPathIds, entry.id);
      } else {
        onOpenTab(rootEntry.tabId);
      }
      return [{ kind: "success", text: `Opening ${entry.name}...` }];
    }

    if (entry.kind === "directory") {
      const targetSubPath = [...subPathIds, entry.id];
      if (onOpenFileExplorer) {
        onOpenFileExplorer(rootEntry.tabId, targetSubPath, null);
      } else {
        onOpenTab(rootEntry.tabId);
      }
      return [{ kind: "success", text: `Opening folder ${entry.name}...` }];
    }

    if (entry.onOpen) {
      entry.onOpen();
    } else if (entry.tabId) {
      onOpenTab(entry.tabId);
    } else if (entry.href) {
      onNavigate(entry.href);
    }
    return [{ kind: "success", text: `Launching ${entry.name}...` }];
  };

  const executeCommand = (rawInput: string) => {
    const trimmed = rawInput.trim();
    const echoEntry: Omit<TerminalLine, "id"> = {
      kind: "command",
      text: `${promptPrefix} ${rawInput}`,
    };

    if (!trimmed) {
      appendLines([echoEntry]);
      return;
    }

    setCommandHistory((prev) => [...prev, trimmed]);
    setHistoryIndex(-1);

    const firstSpace = trimmed.search(/\s/);
    const verb = (firstSpace === -1 ? trimmed : trimmed.slice(0, firstSpace)).toLowerCase();
    const rest = firstSpace === -1 ? "" : trimmed.slice(firstSpace + 1).trim();

    if (verb === "clear" || verb === "cls") {
      setLines([]);
      return;
    }

    if (verb === "exit") {
      appendLines([echoEntry, { kind: "info", text: "Closing Console..." }]);
      onClose();
      return;
    }

    if (verb === "adamball") {
      if (adamModeEnabled) {
        appendLines([
          echoEntry,
          {
            kind: "info",
            text: "Adam Mode is already active. Check the Games folder!",
          },
        ]);
      } else {
        onEnableAdamMode?.();
        triggerMichaelAiEvent("secret-adammode");
        if (dirStack[0]?.id === "games") {
          setDirStack([getGamesDirectory(true)]);
        }
        appendLines([
          echoEntry,
          {
            kind: "success",
            text: "ADAM MODE ACTIVATED. 5 secret games unlocked in Games!",
          },
        ]);
      }
      return;
    }

    if (verb === "michaelstemple") {
      if (isTempleMode) {
        appendLines([
          echoEntry,
          {
            kind: "info",
            text: "Already running Michael's Temple V5.4 (Ring-0).",
          },
        ]);
      } else {
        onTriggerTempleMode?.();
        appendLines([
          echoEntry,
          { kind: "success", text: "Entering Ring-0..." },
          {
            kind: "success",
            text: "Rebuilding OS as Michael's Temple V5.4...",
          },
        ]);
      }
      return;
    }

    if (verb === "hammertime") {
      if (isHammerUnlocked) {
        appendLines([
          echoEntry,
          {
            kind: "info",
            text: "The hammer is already waiting on the desk.",
          },
        ]);
      } else {
        unlockHammer();
        triggerMichaelAiEvent("secret-hammertime");
        appendLines([
          echoEntry,
          {
            kind: "success",
            text: "STOP. HAMMER TIME! A hammer has appeared on the desk.",
          },
        ]);
      }
      return;
    }

    if (verb === "share") {
      const parsed = parseConsoleShareArgs(rest);
      if (!parsed.ok) {
        appendLines([
          echoEntry,
          ...parsed.errorLines.map((text) => ({ kind: "error" as const, text })),
        ]);
        return;
      }

      const url = buildShareLink(window.location.origin, parsed.payload);
      appendLines([
        echoEntry,
        {
          kind: "success",
          text: "Custom share link generated (click link to copy):",
        },
        {
          kind: "link",
          text: url,
          copyValue: url,
        },
      ]);
      return;
    }

    if (verb === "scams") {
      const arg = normalizeToken(rest);
      if (!arg) {
        appendLines([
          echoEntry,
          {
            kind: "info",
            text: `Scam popups are currently ${scamsDisabled ? "disabled" : "enabled"}. Usage: scams [enabled|disabled]`,
          },
        ]);
        return;
      }

      if (arg === "disabled" || arg === "disable" || arg === "off") {
        if (scamsDisabled) {
          appendLines([
            echoEntry,
            { kind: "info", text: "Scam popups are already disabled." },
          ]);
        } else {
          onSetScamsDisabled?.(true);
          triggerMichaelAiEvent("console-command", { command: "scams disabled" });
          appendLines([
            echoEntry,
            { kind: "success", text: "Scam popups disabled." },
          ]);
        }
        return;
      }

      if (arg === "enabled" || arg === "enable" || arg === "on") {
        if (!scamsDisabled) {
          appendLines([
            echoEntry,
            { kind: "info", text: "Scam popups are already enabled." },
          ]);
        } else {
          onSetScamsDisabled?.(false);
          triggerMichaelAiEvent("console-command", { command: "scams enabled" });
          appendLines([
            echoEntry,
            { kind: "success", text: "Scam popups enabled." },
          ]);
        }
        return;
      }

      appendLines([
        echoEntry,
        {
          kind: "error",
          text: `Invalid option '${rest}'. Usage: scams [enabled|disabled]`,
        },
      ]);
      return;
    }

    if (verb === "mtos") {
      if (!isTempleMode) {
        appendLines([
          echoEntry,
          { kind: "info", text: "Already running classic MTOS." },
        ]);
      } else {
        onExitTempleMode?.();
        appendLines([
          echoEntry,
          { kind: "success", text: "Returning to classic MTOS..." },
        ]);
      }
      return;
    }

    if (verb === "help" || verb === "?") {
      triggerMichaelAiEvent("console-command", { command: "help" });
      appendLines([
        echoEntry,
        { kind: "info", text: "Available commands:" },
        { kind: "output", text: "  help              Show this command list" },
        { kind: "output", text: "  ls / dir          List items in current directory" },
        { kind: "output", text: "  cd <dir>          Navigate folders (e.g. 'cd Recycle Bin', 'cd ..')" },
        { kind: "output", text: "  echo <text>       Print text to the console" },
        { kind: "output", text: "  open <target>     Open an app, folder, or file (e.g. 'open .')" },
        { kind: "output", text: "  clear / cls       Clear terminal output" },
        { kind: "output", text: "  whoami            Display current user session" },
        { kind: "output", text: "  pwd               Print working directory" },
        { kind: "output", text: "  date              Print current local date and time" },
        {
          kind: "output",
          text: isTempleMode
            ? "  neofetch / ver    Display Michael's Temple V5.4 system specs"
            : "  neofetch / ver    Display MTOS system specs",
        },
        { kind: "output", text: "  scams <state>     Enable or disable scam popups (enabled/disabled)" },
        { kind: "output", text: "  share [name] [loc] Generate a custom envelope share link ([custom] optional)" },
        { kind: "output", text: "  exit              Close Console window" },
        { kind: "output", text: "" },
        { kind: "info", text: "Tip: Type 'cd Recycle Bin' to explore files, or type any app/file name directly." },
      ]);
      return;
    }

    if (verb === "ls" || verb === "dir") {
      if (currentDir) {
        appendLines([
          echoEntry,
          { kind: "info", text: `Directory of ${currentPath}:` },
          ...(currentDir.items.length === 0
            ? [{ kind: "output" as const, text: "  (empty directory)" }]
            : currentDir.items.map((item) => {
                const badge =
                  item.kind === "directory"
                    ? "<DIR> "
                    : item.kind === "file"
                    ? "<FILE>"
                    : "<APP> ";
                return {
                  kind: "output" as const,
                  text: `  ${badge}  ${item.name}`,
                };
              })),
        ]);
        return;
      }

      const desktopApps = APPS.filter((a) => a.kind !== "Tray App");
      const trayApps = APPS.filter((a) => a.kind === "Tray App");
      appendLines([
        echoEntry,
        { kind: "info", text: `Desktop Apps (${currentPath}):` },
        ...desktopApps.map((app) => ({
          kind: "output" as const,
          text: `  ${app.name.padEnd(14, " ")} [${app.kind}]  ${app.description}`,
        })),
        { kind: "output", text: "" },
        { kind: "info", text: "System Tray Apps:" },
        ...trayApps.map((app) => ({
          kind: "output" as const,
          text: `  ${app.name.padEnd(14, " ")} [${app.kind}]     ${app.description}`,
        })),
      ]);
      return;
    }

    if (verb === "cd") {
      const cleaned = rest.replace(/^['"]|['"]$/g, "").trim();
      if (
        !cleaned ||
        cleaned === "~" ||
        cleaned === "/" ||
        cleaned === "\\" ||
        cleaned.toLowerCase() === "desktop"
      ) {
        setDirStack([]);
        appendLines([echoEntry]);
        return;
      }

      let nextStack: FileExplorerDirectory[] = [...dirStack];
      let pathRemainder = cleaned;

      if (/^c:\\mtos\\desktop(?:[\\/]|$)/i.test(pathRemainder)) {
        nextStack = [];
        pathRemainder = pathRemainder.replace(/^c:\\mtos\\desktop[\\/]*/i, "");
      } else if (pathRemainder.startsWith("/") || pathRemainder.startsWith("\\")) {
        nextStack = [];
        pathRemainder = pathRemainder.replace(/^[\\/]+/, "");
      }

      const segments = pathRemainder.split(/[\\/]+/).filter(Boolean);
      for (const seg of segments) {
        if (seg === ".") continue;
        if (seg === "..") {
          if (nextStack.length > 0) {
            nextStack.pop();
          }
          continue;
        }

        const top = nextStack[nextStack.length - 1];
        if (!top) {
          const rootMatch = findDesktopDirectory(desktopDirectories, seg);
          if (rootMatch) {
            nextStack.push(rootMatch.directory);
            continue;
          }
          const matchedApp = findAppByName(seg);
          if (matchedApp) {
            appendLines([
              echoEntry,
              {
                kind: "error",
                text: `'${matchedApp.name}' is an app, not a directory. Type 'open ${matchedApp.name.toLowerCase()}' to launch it.`,
              },
            ]);
            return;
          }
          appendLines([
            echoEntry,
            {
              kind: "error",
              text: `The system cannot find the path '${cleaned}'. Type 'ls' to see available apps and folders.`,
            },
          ]);
          return;
        }

        const child = findChildEntry(top, seg);
        if (!child) {
          appendLines([
            echoEntry,
            {
              kind: "error",
              text: `Directory '${seg}' not found in ${top.name}. Type 'ls' to list contents.`,
            },
          ]);
          return;
        }

        if (child.kind !== "directory") {
          appendLines([
            echoEntry,
            {
              kind: "error",
              text: `'${child.name}' is a ${child.kind}, not a directory. Use 'open ${child.name}' instead.`,
            },
          ]);
          return;
        }

        nextStack.push(child);
      }

      setDirStack(nextStack);
      if (nextStack.length > 0) {
        const nextRoot = desktopDirectories.find(
          (d) => d.directory.id === nextStack[0].id
        );
        if (nextRoot) {
          onSyncFileExplorer?.(
            nextRoot.tabId,
            nextStack.slice(1).map((d) => d.id)
          );
        }
      }
      appendLines([echoEntry]);
      return;
    }

    if (verb === "echo") {
      appendLines([echoEntry, { kind: "output", text: rest }]);
      return;
    }

    if (verb === "whoami") {
      appendLines([echoEntry, { kind: "output", text: "mtos\\michael-tahirovic (Guest Session)" }]);
      return;
    }

    if (verb === "pwd") {
      appendLines([echoEntry, { kind: "output", text: currentPath }]);
      return;
    }

    if (verb === "date") {
      appendLines([echoEntry, { kind: "output", text: new Date().toString() }]);
      return;
    }

    if (verb === "neofetch" || verb === "ver") {
      appendLines([
        echoEntry,
        { kind: "system", text: "  __  __ _____ ___  ____  " },
        {
          kind: "system",
          text: isTempleMode
            ? " |  \\/  |_   _/ _ \\/ ___|   OS: Michael's Temple V5.4"
            : " |  \\/  |_   _/ _ \\/ ___|   OS: MTOS v.2004.9",
        },
        { kind: "system", text: " | |\\/| | | || | | \\___ \\   User: Michael Tahirovic" },
        { kind: "system", text: " | |  | | | || |_| |___) |  Education: WLU Honours BBA / BSc CS" },
        {
          kind: "system",
          text: isTempleMode
            ? " |_|  |_| |_| \\___/|____/   Shell: Adam.HC"
            : " |_|  |_| |_| \\___/|____/   Shell: mtcmd.exe",
        },
      ]);
      return;
    }

    if (verb === "open" || verb === "start") {
      if (!rest) {
        appendLines([
          echoEntry,
          { kind: "error", text: `Usage: ${verb} <target>. Run 'ls' to see items.` },
        ]);
        return;
      }

      if (rest === "." && currentDir && activeRootEntry) {
        const subPathIds = dirStack.slice(1).map((d) => d.id);
        if (onOpenFileExplorer) {
          onOpenFileExplorer(activeRootEntry.tabId, subPathIds, null);
        } else {
          onOpenTab(activeRootEntry.tabId);
        }
        appendLines([echoEntry, { kind: "success", text: `Opening ${currentDir.name}...` }]);
        return;
      }

      if (currentDir && activeRootEntry) {
        const child = findChildEntry(currentDir, rest);
        if (child) {
          const subPathIds = dirStack.slice(1).map((d) => d.id);
          appendLines([echoEntry, ...openDirectoryEntry(child, activeRootEntry, subPathIds)]);
          return;
        }
      }

      const matched = findAppByName(rest);
      if (matched) {
        appendLines([echoEntry, ...launchApp(matched)]);
      } else {
        appendLines([
          echoEntry,
          { kind: "error", text: `'${rest}' not found. Type 'ls' to list available items.` },
        ]);
      }
      return;
    }

    // Check current directory item match first when inside a FileExplorer folder
    if (currentDir && activeRootEntry) {
      const child = findChildEntry(currentDir, trimmed);
      if (child) {
        const subPathIds = dirStack.slice(1).map((d) => d.id);
        appendLines([echoEntry, ...openDirectoryEntry(child, activeRootEntry, subPathIds)]);
        return;
      }
    }

    // Direct app name invocation (e.g. "about me", "projects", "github")
    const directApp = findAppByName(trimmed);
    if (directApp) {
      appendLines([echoEntry, ...launchApp(directApp)]);
      return;
    }

    appendLines([
      echoEntry,
      {
        kind: "error",
        text: `'${trimmed}' is not recognized as a command or item. Type 'help' for commands or 'ls' to list contents.`,
      },
    ]);
  };

  const handleAutocomplete = () => {
    const raw = input;
    const trimmed = raw.trim().toLowerCase();
    if (!trimmed) return;

    // Complete state targets for "scams <partial>"
    if (trimmed.startsWith("scams ")) {
      const partial = raw.slice(raw.toLowerCase().indexOf("scams ") + 6).trimStart().toLowerCase();
      const stateMatch = (["enabled", "disabled"] as const).find((state) =>
        state.startsWith(partial)
      );
      if (stateMatch) {
        setInput(`scams ${stateMatch}`);
      }
      return;
    }

    // Complete folder targets for "cd <partial>"
    if (trimmed.startsWith("cd ")) {
      const partial = raw.slice(raw.toLowerCase().indexOf("cd ") + 3).trimStart().toLowerCase();
      const dirOptions = currentDir
        ? [
            "..",
            ...currentDir.items
              .filter((item) => item.kind === "directory")
              .map((item) => item.name),
          ]
        : desktopDirectories.map((entry) => entry.directory.name);
      const dirMatch = dirOptions.find((name) =>
        name.toLowerCase().startsWith(partial)
      );
      if (dirMatch) {
        setInput(`cd ${dirMatch}`);
      }
      return;
    }

    // If user typed "open <partial>" or "start <partial>", complete directory items then apps
    if (trimmed.startsWith("open ") || trimmed.startsWith("start ")) {
      const firstWs = raw.search(/\s/);
      const prefix = raw.slice(0, firstWs).toLowerCase();
      const partial = raw.slice(firstWs + 1).trimStart().toLowerCase();
      const childMatch = currentDir?.items.find((item) =>
        item.name.toLowerCase().startsWith(partial)
      );
      if (childMatch) {
        setInput(`${prefix} ${childMatch.name}`);
        return;
      }
      const appMatch = APPS.find((app) =>
        app.name.toLowerCase().startsWith(partial)
      );
      if (appMatch) {
        setInput(`${prefix} ${appMatch.name.toLowerCase()}`);
      }
      return;
    }

    const candidates = [
      ...COMMAND_NAMES,
      ...(currentDir ? currentDir.items.map((item) => item.name) : []),
      ...APPS.map((a) => a.name.toLowerCase()),
    ];

    const match = candidates.find((candidate) =>
      candidate.toLowerCase().startsWith(trimmed)
    );
    if (match) {
      setInput(match);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const current = input;
      setInput("");
      executeCommand(current);
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (commandHistory.length === 0) return;
      const nextIdx =
        historyIndex === -1 ? commandHistory.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(nextIdx);
      setInput(commandHistory[nextIdx]);
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIndex === -1) return;
      if (historyIndex >= commandHistory.length - 1) {
        setHistoryIndex(-1);
        setInput("");
      } else {
        const nextIdx = historyIndex + 1;
        setHistoryIndex(nextIdx);
        setInput(commandHistory[nextIdx]);
      }
      return;
    }

    if (e.key === "Tab") {
      e.preventDefault();
      handleAutocomplete();
    }
  };

  const activeLineStyle = isTempleMode ? TEMPLE_LINE_STYLE : LINE_STYLE;

  return (
    <div
      onMouseDown={(e) => {
        e.stopPropagation();
        onFocusWindow();
      }}
      onClick={() => inputRef.current?.focus()}
      className={`flex-1 flex flex-col w-full h-full font-mono text-xs sm:text-[13px] leading-relaxed p-3 overflow-y-auto scrollbar-retro cursor-text select-text ${
        isTempleMode
          ? "bg-[#ffffff] text-[#000000] border-0"
          : "bg-[#0c0c0c] text-[#d4d4d4]"
      }`}
    >
      <div className="space-y-0.5 whitespace-pre-wrap break-words">
        {lines.map((line) => (
          <div key={line.id} className={`min-h-[1.25em] ${line.copyValue ? "" : activeLineStyle[line.kind]}`}>
            {line.copyValue ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCopyLine(line.id, line.copyValue!);
                }}
                onMouseDown={(e) => e.stopPropagation()}
                title="Click to copy link"
                className={`inline-flex flex-wrap items-center gap-2 bg-transparent border-0 p-0 font-mono text-xs sm:text-[13px] ${activeLineStyle[line.kind]}`}
              >
                <span className="break-all text-left">{line.text}</span>
                {copiedLineId === line.id && (
                  <span
                    className={`no-underline shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      isTempleMode
                        ? "bg-[#008800] text-white"
                        : "bg-[#4ade80] text-[#052e16]"
                    }`}
                  >
                    [Copied!]
                  </span>
                )}
              </button>
            ) : (
              line.text
            )}
          </div>
        ))}
      </div>

      <div className="flex items-center gap-1.5 mt-1 shrink-0">
        <span
          className={`font-bold shrink-0 select-none ${
            isTempleMode ? "text-[#0000aa]" : "text-[#4ade80]"
          }`}
        >
          {promptPrefix}
        </span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          onMouseDown={(e) => e.stopPropagation()}
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          aria-label="Console command input"
          placeholder="Type 'help' or an app name..."
          className={`flex-1 min-w-0 bg-transparent outline-none ${
            isTempleMode
              ? "text-[#000000] placeholder:text-[#777777] caret-[#0000aa]"
              : "text-[#f8fafc] placeholder:text-[#52525b] caret-[#4ade80]"
          }`}
        />
      </div>
      <div ref={scrollEndRef} />
    </div>
  );
}
