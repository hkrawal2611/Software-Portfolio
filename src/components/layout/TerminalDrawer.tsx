"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Terminal as TerminalIcon, X } from "lucide-react";
import { profile } from "@/data/profile";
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
];

const BASE_COMMANDS = [
  "help",
  "whoami",
  "skills",
  "ls",
  "cd",
  "cat now",
  "cat contact",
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

export function TerminalDrawer() {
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
        { text: "  whoami         Engineer profile, role & availability" },
        { text: "  skills         Tech Radar breakdown (Adopt / Trial / Assess)" },
        { text: "  ls             List available portfolio routes" },
        { text: "  cd <route>     Navigate to route (e.g. cd /lab, cd garden)" },
        { text: "  cat now        Jump to current focus (/now)" },
        { text: "  cat contact    Display contact & social endpoints" },
        { text: "  clear          Clear terminal output" },
        { text: "  exit           Close drawer (or press Esc)" },
      ]);
      return;
    }

    if (cmd === "whoami") {
      const { identity } = profile;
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
        const items = profile.techRadar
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
      const { links } = profile.identity;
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
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-[#09090B]/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Interactive Terminal CLI"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setIsOpen(false);
        }
      }}
    >
      <div className="w-full max-w-2xl rounded-lg border border-zinc-800 bg-[#111113] overflow-hidden">
        {/* Titlebar */}
        <div className="px-4 py-2.5 border-b border-zinc-800/80 bg-[#09090B]/90 flex items-center justify-between">
          <div className="flex items-center gap-2 font-mono text-xs text-zinc-300">
            <TerminalIcon className="w-3.5 h-3.5 text-emerald-500" />
            <span>~/harsh — cli</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline font-mono text-[11px] text-zinc-500">
              Tab autocomplete &bull; Esc close
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close terminal drawer"
              className="p-1 rounded text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800/60 transition-colors"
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
                <div className="flex items-center gap-2 text-zinc-200">
                  <span className="text-emerald-500">$</span>
                  <span>{block.command}</span>
                </div>
              )}
              {block.lines.map((line, lIdx) => {
                const colorClass =
                  line.tone === "emerald"
                    ? "text-emerald-400"
                    : line.tone === "muted"
                      ? "text-zinc-500"
                      : line.tone === "error"
                        ? "text-red-400"
                        : "text-zinc-300";

                if (line.href) {
                  const isInternal = line.href.startsWith("/");
                  if (isInternal && !line.href.endsWith(".pdf")) {
                    return (
                      <button
                        key={lIdx}
                        type="button"
                        onClick={() => navigateAndClose(line.href!)}
                        className={cn(
                          "block text-left whitespace-pre-wrap hover:text-emerald-400 transition-colors",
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
                        "block whitespace-pre-wrap hover:text-emerald-400 transition-colors",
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
        <div className="px-4 py-3 border-t border-zinc-800/80 bg-[#09090B]/70 flex items-center gap-2 font-mono text-xs">
          <span className="text-emerald-500 font-semibold select-none">~/harsh $</span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="type 'help' or 'cd /lab'..."
            aria-label="Terminal command input"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className="flex-1 bg-transparent text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}

