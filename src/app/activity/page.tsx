import type { Metadata } from "next";
import { Activity as ActivityIcon } from "lucide-react";
import { getActivityDataset } from "@/lib/activity";
import { ActivityDashboard } from "@/components/activity/ActivityDashboard";

export const metadata: Metadata = {
  title: "Activity — Harsh Raval",
  description: "Engineering telemetry, 52-week contribution heatmap, LeetCode log, and daily TIL stream.",
};

export default async function ActivityPage() {
  "use cache";
  const dataset = await getActivityDataset();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      {/* Header */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-zinc-500">
          <ActivityIcon className="w-3.5 h-3.5 text-emerald-500" />
          <span>/activity</span>
          <span className="text-zinc-700">&bull;</span>
          <span className="inline-flex items-center gap-1.5 text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Synced
          </span>
          <span className="text-zinc-700">&bull;</span>
          <span className="tabular-nums">Updated {dataset.rangeEnd}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-50">
          Activity &amp; Telemetry
        </h1>
        <p className="text-sm text-zinc-400 max-w-2xl leading-relaxed">
          Interactive 365-day log unifying repository commits, algorithmic problem solving, daily
          TIL micro-notes, and published engineering write-ups.
        </p>
      </div>

      {/* Divider */}
      <div className="border-t border-zinc-800/80" />

      {/* Interactive Heatmap & Inspector */}
      <ActivityDashboard dataset={dataset} />
    </div>
  );
}
