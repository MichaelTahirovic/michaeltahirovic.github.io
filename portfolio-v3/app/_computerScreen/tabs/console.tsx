"use client";

import { useEffect, useRef, useState } from "react";

interface ConsoleProps {
  isVisible: boolean;
  onOpenTab: (tabId: string) => void;
  onOpenSocialTab: (tabId: string) => void;
  onNavigate: (href: string) => void;
  onFocusWindow: () => void;
  onClose: () => void;
}

type LineKind = "system" | "command" | "output" | "success" | "info" | "error";

interface TerminalLine {
  id: number;
  kind: LineKind;
  text: string;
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

const PROMPT_PREFIX = "C:\\MTOS\\Desktop>";

const INITIAL_LINES: Omit<TerminalLine, "id">[] = [
  { kind: "system", text: "MTOS Command Prompt [Version 1.0.2003]" },
  { kind: "system", text: "(c) Michael Tahirovic Operating System. Type 'help' to list commands." },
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
  "exit",
] as const;

const normalizeToken = (value: string) =>
  value.trim().toLowerCase().replace(/^['"]|['"]$/g, "").replace(/\.exe$/i, "");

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
};

export default function ConsolePage({
  isVisible,
  onOpenTab,
  onOpenSocialTab,
  onNavigate,
  onFocusWindow,
  onClose,
}: ConsoleProps) {
  const nextIdRef = useRef(INITIAL_LINES.length + 1);
  const [lines, setLines] = useState<TerminalLine[]>(() =>
    INITIAL_LINES.map((line, index) => ({ ...line, id: index + 1 }))
  );
  const [input, setInput] = useState("");
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  const scrollEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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

  const executeCommand = (rawInput: string) => {
    const trimmed = rawInput.trim();
    const echoEntry: Omit<TerminalLine, "id"> = {
      kind: "command",
      text: `${PROMPT_PREFIX} ${rawInput}`,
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

    if (verb === "help" || verb === "?") {
      appendLines([
        echoEntry,
        { kind: "info", text: "Available commands:" },
        { kind: "output", text: "  help              Show this command list" },
        { kind: "output", text: "  ls / dir          List all apps on MTOS Screen" },
        { kind: "output", text: "  echo <text>       Print text to the console" },
        { kind: "output", text: "  open <app>        Open an app by name (or type its name directly)" },
        { kind: "output", text: "  clear / cls       Clear terminal output" },
        { kind: "output", text: "  whoami            Display current user session" },
        { kind: "output", text: "  pwd               Print working directory" },
        { kind: "output", text: "  date              Print current local date and time" },
        { kind: "output", text: "  neofetch / ver    Display MTOS system specs" },
        { kind: "output", text: "  exit              Close Console window" },
        { kind: "output", text: "" },
        { kind: "info", text: "Tip: Type any app name directly (e.g. 'projects' or 'about me') to open it." },
      ]);
      return;
    }

    if (verb === "ls" || verb === "dir") {
      const desktopApps = APPS.filter((a) => a.kind !== "Tray App");
      const trayApps = APPS.filter((a) => a.kind === "Tray App");
      appendLines([
        echoEntry,
        { kind: "info", text: "Desktop Apps (C:\\MTOS\\Desktop):" },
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

    if (verb === "echo") {
      appendLines([echoEntry, { kind: "output", text: rest }]);
      return;
    }

    if (verb === "whoami") {
      appendLines([echoEntry, { kind: "output", text: "mtos\\michael-tahirovic (Guest Session)" }]);
      return;
    }

    if (verb === "pwd") {
      appendLines([echoEntry, { kind: "output", text: "C:\\MTOS\\Desktop" }]);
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
        { kind: "system", text: " |  \\/  |_   _/ _ \\/ ___|   OS: MTOS v1.0 (2003 Edition)" },
        { kind: "system", text: " | |\\/| | | || | | \\___ \\   User: Michael Tahirovic" },
        { kind: "system", text: " | |  | | | || |_| |___) |  Education: WLU Honours BBA / BSc CS" },
        { kind: "system", text: " |_|  |_| |_| \\___/|____/   Shell: mtcmd.exe" },
      ]);
      return;
    }

    if (verb === "open" || verb === "start") {
      if (!rest) {
        appendLines([
          echoEntry,
          { kind: "error", text: `Usage: ${verb} <app name>. Run 'ls' to see available apps.` },
        ]);
        return;
      }
      const matched = findAppByName(rest);
      if (matched) {
        appendLines([echoEntry, ...launchApp(matched)]);
      } else {
        appendLines([
          echoEntry,
          { kind: "error", text: `App '${rest}' not found. Type 'ls' to list available apps.` },
        ]);
      }
      return;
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
        text: `'${trimmed}' is not recognized as a command or app. Type 'help' for commands or 'ls' for apps.`,
      },
    ]);
  };

  const handleAutocomplete = () => {
    const trimmed = input.trim().toLowerCase();
    if (!trimmed) return;

    const candidates = [
      ...COMMAND_NAMES,
      ...APPS.map((a) => a.name.toLowerCase()),
    ];

    // If user typed "open <partial>", complete only app names
    if (trimmed.startsWith("open ") || trimmed.startsWith("start ")) {
      const [prefix, ...queryParts] = trimmed.split(/\s+/);
      const partial = queryParts.join(" ");
      const appMatch = APPS.find((app) =>
        app.name.toLowerCase().startsWith(partial)
      );
      if (appMatch) {
        setInput(`${prefix} ${appMatch.name.toLowerCase()}`);
      }
      return;
    }

    const match = candidates.find((candidate) => candidate.startsWith(trimmed));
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

  return (
    <div
      onMouseDown={(e) => {
        e.stopPropagation();
        onFocusWindow();
      }}
      onClick={() => inputRef.current?.focus()}
      className="flex-1 flex flex-col w-full h-full bg-[#0c0c0c] text-[#d4d4d4] font-mono text-xs sm:text-[13px] leading-relaxed p-3 overflow-y-auto scrollbar-retro cursor-text select-text"
    >
      <div className="space-y-0.5 whitespace-pre-wrap break-words">
        {lines.map((line) => (
          <div key={line.id} className={`min-h-[1.25em] ${LINE_STYLE[line.kind]}`}>
            {line.text}
          </div>
        ))}
      </div>

      <div className="flex items-center gap-1.5 mt-1 shrink-0">
        <span className="text-[#4ade80] font-bold shrink-0 select-none">
          {PROMPT_PREFIX}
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
          className="flex-1 min-w-0 bg-transparent text-[#f8fafc] placeholder:text-[#52525b] outline-none caret-[#4ade80]"
        />
      </div>
      <div ref={scrollEndRef} />
    </div>
  );
}
