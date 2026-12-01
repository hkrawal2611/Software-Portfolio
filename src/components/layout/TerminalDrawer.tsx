"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Terminal as TerminalIcon, X } from "lucide-react";
import type { ProfileData } from "@/data/profile";
import { applyTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

interface RouteEntry {
  path: string;
  description: string;
}

const ROUTES: RouteEntry[] = [
  { path: "/", description: "Home — Dual-mode overview (Engineer / Recruiter)" },
  { path: "/activity", description: "Activity — 52-week contribution & LeetCode heatmap" },
  { path: "/garden", description: "Garden — Post-mortems, TILs & architectural notes" },
  { path: "/lab", description: "Lab — Chaos simulator & DuckDB-Wasm SQL tuner" },
  { path: "/now", description: "Now — Current focus, reading & priorities" },
  { path: "/uses", description: "Uses — Workstation hardware & self-hosted stack" },
  { path: "/status", description: "Status — Live runtime health & system telemetry" },
  { path: "/admin", description: "Admin — Protected publishing & live sync studio" },
];

const BASE_COMMANDS = [
  "help",
  "whoami",
  "skills",
  "ls",
  "cd",
  "cat now",
  "cat contact",
  "theme",
  "clear",
  "exit",
] as const;

interface HistoryBlock {
  id: number;
  command?: string;
  lines: Array<{
    text: string;
    tone?: "default" | "muted" | "emerald" | "error";
    href?: string;
  }>;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return target.isContentEditable;
}

const INITIAL_BLOCKS: HistoryBlock[] = [
  {
    id: 0,
    lines: [
      {
        text: "harsh.sh — Obsidian Editorial CLI (type `help` for commands, `Tab` to autocomplete)",
        tone: "muted",
      },
    ],
  },
];

interface TerminalDrawerProps {
  profileData: ProfileData;
}

export function TerminalDrawer({ profileData }: TerminalDrawerProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [blocks, setBlocks] = useState<HistoryBlock[]>(INITIAL_BLOCKS);
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyCursor, setHistoryCursor] = useState<number>(-1);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const nextIdRef = useRef<number>(1);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen((prev) => !prev);
        return;
      }

      if (e.key === "~" && !e.metaKey && !e.ctrlKey && !e.altKey && !isEditableElement(e.target)) {
        e.preventDefault();
        setIsOpen((prev) => !prev);
        return;
      }

      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    const handleOpenEvent = () => setIsOpen(true);
    const handleToggleEvent = () => setIsOpen((prev) => !prev);

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("harsh:open-terminal", handleOpenEvent);
    window.addEventListener("harsh:toggle-terminal", handleToggleEvent);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("harsh:open-terminal", handleOpenEvent);
      window.removeEventListener("harsh:toggle-terminal", handleToggleEvent);
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
  }, [isOpen]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [blocks, isOpen]);

  const appendBlock = (
    command: string,
    lines: HistoryBlock["lines"]
  ) => {
    const id = nextIdRef.current++;
    setBlocks((prev) => [...prev, { id, command, lines }]);
  };

  const navigateAndClose = (route: string) => {
    setIsOpen(false);
    router.push(route);
  };

  const executeCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;

    setCmdHistory((prev) => [...prev, trimmed]);
    setHistoryCursor(-1);

    const lower = trimmed.toLowerCase();
    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts.slice(1).join(" ");

    if (cmd === "clear") {
      setBlocks(INITIAL_BLOCKS);
      return;
    }

    if (cmd === "exit" || cmd === "quit") {
      setIsOpen(false);
      return;
    }

    if (cmd === "help") {
      appendBlock(trimmed, [
        { text: "Available commands:", tone: "emerald" },
        { text: "  whoami               Engineer profile, role & availability" },
        { text: "  skills               Tech Radar breakdown (Adopt / Trial / Assess)" },
        { text: "  ls                   List available portfolio routes" },
        { text: "  cd <route>           Navigate to route (e.g. cd /lab, cd garden)" },
        { text: "  cat now              Jump to current focus (/now)" },
        { text: "  cat contact          Display contact & social endpoints" },
        { text: "  theme [light|dark]   Switch or toggle Obsidian theme" },
        { text: "  clear                Clear terminal output" },
        { text: "  exit                 Close drawer (or press Esc)" },
      ]);
      return;
    }

    if (cmd === "theme") {
      const targetArg = arg.trim().toLowerCase();
      const currentlyDark = document.documentElement.classList.contains("dark");
      if (targetArg === "light" || targetArg === "dark") {
        applyTheme(targetArg);
        appendBlock(trimmed, [{ text: `Theme set to ${targetArg} mode.`, tone: "emerald" }]);
      } else if (!targetArg || targetArg === "toggle") {
        const nextTheme = currentlyDark ? "light" : "dark";
        applyTheme(nextTheme);
        appendBlock(trimmed, [{ text: `Theme toggled to ${nextTheme} mode.`, tone: "emerald" }]);
      } else {
        appendBlock(trimmed, [
          { text: `Usage: theme [light|dark|toggle]`, tone: "error" },
        ]);
      }
      return;
    }

    if (cmd === "whoami") {
      const { identity } = profileData;
      appendBlock(trimmed, [
        { text: `${identity.name} — ${identity.role}`, tone: "emerald" },
        { text: `Location: ${identity.location}`, tone: "muted" },
        { text: `Status:   ${identity.availability}`, tone: "muted" },
        { text: identity.engineerPitch },
      ]);
      return;
    }

    if (cmd === "skills") {
      const tiers = ["Adopt", "Trial", "Assess"] as const;
      const lines: HistoryBlock["lines"] = [];
      for (const tier of tiers) {
        const items = profileData.techRadar
          .filter((item) => item.status === tier)
          .map((item) => item.name);
        lines.push({
          text: `[${tier.toUpperCase()}] ${items.join(" · ")}`,
          tone: tier === "Adopt" ? "emerald" : "default",
        });
      }
      appendBlock(trimmed, lines);
      return;
    }

    if (cmd === "ls") {
      appendBlock(
        trimmed,
        ROUTES.map((r) => ({
          text: `${r.path.padEnd(11, " ")} ${r.description}`,
          href: r.path,
          tone: "default" as const,
        }))
      );
      return;
    }

    if (cmd === "cd") {
      if (!arg || arg === "~" || arg === "/") {
        appendBlock(trimmed, [{ text: "Navigating to / ...", tone: "emerald" }]);
        navigateAndClose("/");
        return;
      }

      const normalized = arg.startsWith("/") ? arg.toLowerCase() : `/${arg.toLowerCase()}`;
      const match = ROUTES.find((r) => r.path === normalized);
      if (match) {
        appendBlock(trimmed, [{ text: `Navigating to ${match.path} ...`, tone: "emerald" }]);
        navigateAndClose(match.path);
      } else {
        appendBlock(trimmed, [
          {
            text: `cd: no such route: ${arg}. Run 'ls' to see valid paths.`,
            tone: "error",
          },
        ]);
      }
      return;
    }

    if (lower === "cat now") {
      appendBlock(trimmed, [{ text: "Jumping to /now ...", tone: "emerald" }]);
      navigateAndClose("/now");
      return;
    }

    if (lower === "cat contact") {
      const { links } = profileData.identity;
      appendBlock(trimmed, [
        { text: "Contact endpoints:", tone: "emerald" },
        { text: `  Email:    ${links.email.replace(/^mailto:/, "")}`, href: links.email },
        { text: `  GitHub:   ${links.github}`, href: links.github },
        { text: `  LinkedIn: ${links.linkedin}`, href: links.linkedin },
        { text: `  Resume:   ${links.resume}`, href: links.resume },
      ]);
      return;
    }

    appendBlock(trimmed, [
      {
        text: `zsh: command not found: ${cmd}. Type 'help' for supported commands.`,
        tone: "error",
      },
    ]);
  };

  const handleAutocomplete = () => {
    const val = input;
    if (!val.trim()) return;

    const lower = val.toLowerCase();
    if (lower.startsWith("cd ")) {
      const partial = lower.slice(3).trim();
      const target = partial.startsWith("/") ? partial : `/${partial}`;
      const match = ROUTES.find((r) => r.path.startsWith(target));
      if (match) {
        setInput(`cd ${match.path}`);
      }
      return;
    }

    const cmdMatch = BASE_COMMANDS.find((c) => c.startsWith(lower));
    if (cmdMatch) {
      setInput(cmdMatch === "cd" ? "cd " : cmdMatch);
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const current = input;
      setInput("");
      executeCommand(current);
      return;
    }

    if (e.key === "Tab") {
      e.preventDefault();
      handleAutocomplete();
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (cmdHistory.length === 0) return;
      const nextCursor =
        historyCursor === -1 ? cmdHistory.length - 1 : Math.max(0, historyCursor - 1);
      setHistoryCursor(nextCursor);
      setInput(cmdHistory[nextCursor]);
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyCursor === -1) return;
      if (historyCursor >= cmdHistory.length - 1) {
        setHistoryCursor(-1);
        setInput("");
      } else {
        const nextCursor = historyCursor + 1;
        setHistoryCursor(nextCursor);
        setInput(cmdHistory[nextCursor]);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-canvas/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Interactive Terminal CLI"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setIsOpen(false);
        }
      }}
    >
      <div className="w-full max-w-2xl rounded-lg border border-hairline bg-surface overflow-hidden">
        {/* Titlebar */}
        <div className="px-4 py-2.5 border-b border-hairline/80 bg-surface-subtle flex items-center justify-between">
          <div className="flex items-center gap-2 font-mono text-xs text-ink-secondary">
            <TerminalIcon className="w-3.5 h-3.5 text-accent" />
            <span>~/harsh — cli</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline font-mono text-[11px] text-ink-muted">
              Tab autocomplete &bull; Esc close
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close terminal drawer"
              className="p-1 rounded text-ink-muted hover:text-ink hover:bg-surface-elevated transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Scrollback Output */}
        <div
          ref={scrollRef}
          onClick={() => inputRef.current?.focus()}
          className="p-4 h-72 sm:h-80 overflow-y-auto space-y-3 font-mono text-xs leading-relaxed cursor-text"
        >
          {blocks.map((block) => (
            <div key={block.id} className="space-y-1">
              {block.command && (
                <div className="flex items-center gap-2 text-ink">
                  <span className="text-accent">$</span>
                  <span>{block.command}</span>
                </div>
              )}
              {block.lines.map((line, lIdx) => {
                const colorClass =
                  line.tone === "emerald"
                    ? "text-accent-text"
                    : line.tone === "muted"
                      ? "text-ink-muted"
                      : line.tone === "error"
                        ? "text-red-600 dark:text-red-400"
                        : "text-ink-secondary";

                if (line.href) {
                  const isInternal = line.href.startsWith("/");
                  if (isInternal && !line.href.endsWith(".pdf")) {
                    return (
                      <button
                        key={lIdx}
                        type="button"
                        onClick={() => navigateAndClose(line.href!)}
                        className={cn(
                          "block text-left whitespace-pre-wrap hover:text-accent-text transition-colors",
                          colorClass
                        )}
                      >
                        {line.text}
                      </button>
                    );
                  }
                  return (
                    <a
                      key={lIdx}
                      href={line.href}
                      target={line.href.startsWith("http") ? "_blank" : undefined}
                      rel={line.href.startsWith("http") ? "noopener noreferrer" : undefined}
                      className={cn(
                        "block whitespace-pre-wrap hover:text-accent-text transition-colors",
                        colorClass
                      )}
                    >
                      {line.text}
                    </a>
                  );
                }

                return (
                  <div key={lIdx} className={cn("whitespace-pre-wrap", colorClass)}>
                    {line.text}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {/* Prompt Input */}
        <div className="px-4 py-3 border-t border-hairline/80 bg-surface-subtle flex items-center gap-2 font-mono text-xs">
          <span className="text-accent font-semibold select-none">~/harsh $</span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="type 'help', 'theme light', or 'cd /lab'..."
            aria-label="Terminal command input"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className="flex-1 bg-transparent text-ink placeholder:text-ink-muted focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
