"use client";

import { Terminal } from "lucide-react";

interface TelemetryBarProps {
  focusText: string;
}

export function TelemetryBar({ focusText }: TelemetryBarProps) {
  return (
    <div
      className="fixed bottom-0 inset-x-0 z-40 h-9 border-t border-hairline/80 bg-canvas/90 backdrop-blur-md transition-colors"
      role="status"
      aria-label="Ambient developer telemetry"
    >
      <div className="max-w-5xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 font-mono text-[11px] text-ink-muted">
        {/* Left: Live Emerald Dot + Current Focus */}
        <div className="flex items-center gap-2 min-w-0">
          <span className="relative flex h-1.5 w-1.5 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75" />
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-accent" />
          </span>
          <span className="truncate text-ink-secondary">{focusText}</span>
        </div>

        {/* Right: Monospace Hints */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("harsh:toggle-terminal"))}
            className="inline-flex items-center gap-1.5 text-ink-secondary hover:text-accent-text transition-colors focus:outline-none"
          >
            <Terminal className="w-3 h-3 text-accent" />
            <span>&#8984;K terminal</span>
          </button>

          <span className="hidden sm:inline text-hairline-hover">&bull;</span>
          <span className="hidden sm:inline text-ink-muted">F12 inspect</span>
        </div>
      </div>
    </div>
  );
}
