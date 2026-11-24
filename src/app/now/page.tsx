import type { Metadata } from "next";
import { Clock } from "lucide-react";

export const metadata: Metadata = {
  title: "Now — Harsh Raval",
  description: "What I'm currently working on, learning, and thinking about.",
};

export default function NowPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      {/* Header */}
      <div className="space-y-3 mb-8">
        <div className="flex items-center gap-2 text-xs font-mono text-zinc-500">
          <Clock className="w-3.5 h-3.5 text-emerald-500" />
          <span>/now</span>
          <span className="text-zinc-700">&bull;</span>
          <span className="tabular-nums">Phase 0</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-50">
          Now
        </h1>
        <p className="text-sm text-zinc-400 max-w-2xl leading-relaxed">
          A dedicated page inspired by Derek Sivers, chronicling current engineering priorities,
          technical investigations, and daily routines.
        </p>
      </div>

      {/* Divider */}
      <div className="border-t border-zinc-800/80 mb-8" />

      {/* Status Note Card */}
      <div className="rounded-lg border border-zinc-800 bg-[#111113] p-6 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono text-zinc-400">NOW_STATUS</span>
          <span className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            LIVE
          </span>
        </div>
        <p className="text-xs text-zinc-400 leading-relaxed">
          Now log schema active. Upcoming iterations will feature dynamic markdown-driven
          updates reflecting active sprints, reading logs, and research priorities.
        </p>
      </div>
    </div>
  );
}

