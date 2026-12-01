import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";
import { Activity as ActivityIcon } from "lucide-react";
import { getActivityDataset } from "@/lib/activity";
import { ActivityDashboard } from "@/components/activity/ActivityDashboard";

export const metadata: Metadata = {
  title: "Activity — Harsh Raval",
  description: "Engineering telemetry, 52-week contribution heatmap, LeetCode log, and daily TIL stream.",
};

export default async function ActivityPage() {
  "use cache";
  cacheTag("activity");
  cacheLife("minutes");

  const dataset = await getActivityDataset();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      {/* Header */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-ink-muted">
          <ActivityIcon className="w-3.5 h-3.5 text-accent" />
          <span>/activity</span>
          <span className="text-hairline-hover">&bull;</span>
          <span className="inline-flex items-center gap-1.5 text-accent-text">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            {dataset.isSeed ? "Sample Seed" : "Live Synced"}
          </span>
          <span className="text-hairline-hover">&bull;</span>
          <span className="tabular-nums">Updated {dataset.rangeEnd}</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
          Activity &amp; Telemetry
        </h1>

        <p className="text-sm text-ink-secondary max-w-2xl leading-relaxed">
          Interactive 365-day log unifying repository commits, algorithmic problem solving, daily
          TIL micro-notes, and published engineering write-ups.
        </p>

        {/* Live Account Badges or Setup Hint */}
        {(dataset.githubStats || dataset.leetcodeStats) ? (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-mono">
            {dataset.githubStats && (
              <a
                href={`https://github.com/${dataset.githubStats.username}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 rounded border border-hairline bg-surface hover:border-hairline-hover text-ink-secondary transition-colors"
              >
                GitHub @{dataset.githubStats.username} &bull; {dataset.githubStats.publicRepos} repos
              </a>
            )}
            {dataset.leetcodeStats && (
              <a
                href={`https://leetcode.com/u/${dataset.leetcodeStats.username}/`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 rounded border border-accent-border bg-accent-surface text-accent-text transition-colors tabular-nums"
              >
                LeetCode @{dataset.leetcodeStats.username} &bull; {dataset.leetcodeStats.totalSolved} solved ({dataset.leetcodeStats.easy}E / {dataset.leetcodeStats.medium}M / {dataset.leetcodeStats.hard}H)
              </a>
            )}
          </div>
        ) : dataset.isSeed ? (
          <div className="text-xs font-mono text-ink-muted pt-1">
            Currently displaying starter seed data. Set your real handles in{" "}
            <Link href="/admin" className="text-accent-text hover:underline underline-offset-4">
              /admin
            </Link>{" "}
            or <code className="text-ink-secondary">.env</code> to sync live GitHub &amp; LeetCode.
          </div>
        ) : null}
      </div>

      {/* Divider */}
      <div className="border-t border-hairline/80" />

      {/* Interactive Heatmap & Inspector */}
      <ActivityDashboard dataset={dataset} />
    </div>
  );
}
