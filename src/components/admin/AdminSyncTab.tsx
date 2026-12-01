"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, RefreshCw, RotateCcw, Webhook } from "lucide-react";
import type { ActivitySummary, GitHubLiveStats, LeetCodeLiveStats } from "@/types/activity";

export interface SyncStatusSnapshot {
  handles: {
    githubUsername: string;
    leetcodeUsername: string;
  };
  hasGithubToken: boolean;
  hasWebhookSecret: boolean;
  generatedAt: string;
  isSeed: boolean;
  summary: ActivitySummary;
  githubStats: GitHubLiveStats | null;
  leetcodeStats: LeetCodeLiveStats | null;
}

interface AdminSyncTabProps {
  initialStatus: SyncStatusSnapshot;
}

export function AdminSyncTab({ initialStatus }: AdminSyncTabProps) {
  const [status, setStatus] = useState<SyncStatusSnapshot>(initialStatus);
  const [ghUser, setGhUser] = useState(initialStatus.handles.githubUsername);
  const [lcUser, setLcUser] = useState(initialStatus.handles.leetcodeUsername);
  const [syncing, setSyncing] = useState(false);
  const [lastReport, setLastReport] = useState<{
    githubSynced: boolean;
    leetcodeSynced: boolean;
    githubCommitsAdded: number;
    leetcodeProblemsAdded: number;
    warnings: string[];
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const runSync = async (resetSeed: boolean) => {
    setSyncing(true);
    setErrorMsg(null);

    try {
      // Persist handles into profile.json first if they were edited here
      if (
        ghUser.trim() !== status.handles.githubUsername ||
        lcUser.trim() !== status.handles.leetcodeUsername
      ) {
        const profRes = await fetch("/api/admin/profile", { cache: "no-store" });
        if (profRes.ok) {
          const profData = (await profRes.json()) as {
            profile: {
              identity: {
                handles: { githubUsername: string; leetcodeUsername: string };
                links: { github: string };
              };
            };
          };
          const nextGithubUrl = ghUser.trim()
            ? `https://github.com/${ghUser.trim()}`
            : profData.profile.identity.links.github;

          await fetch("/api/admin/profile", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              profile: {
                ...profData.profile,
                identity: {
                  ...profData.profile.identity,
                  handles: {
                    githubUsername: ghUser.trim(),
                    leetcodeUsername: lcUser.trim(),
                  },
                  links: {
                    ...profData.profile.identity.links,
                    github: nextGithubUrl,
                  },
                },
              },
            }),
          });
        }
      }

      const res = await fetch("/api/admin/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resetSeed,
          githubUsername: ghUser.trim(),
          leetcodeUsername: lcUser.trim(),
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        githubSynced: boolean;
        leetcodeSynced: boolean;
        githubCommitsAdded: number;
        leetcodeProblemsAdded: number;
        warnings: string[];
        summary: ActivitySummary;
        generatedAt: string;
        isSeed: boolean;
        githubStats: GitHubLiveStats | null;
        leetcodeStats: LeetCodeLiveStats | null;
      };

      if (!res.ok) {
        setErrorMsg(data.error ?? "Sync failed.");
        return;
      }

      setStatus((prev) => ({
        ...prev,
        handles: { githubUsername: ghUser.trim(), leetcodeUsername: lcUser.trim() },
        generatedAt: data.generatedAt,
        isSeed: data.isSeed,
        summary: data.summary,
        githubStats: data.githubStats,
        leetcodeStats: data.leetcodeStats,
      }));
      setLastReport({
        githubSynced: data.githubSynced,
        leetcodeSynced: data.leetcodeSynced,
        githubCommitsAdded: data.githubCommitsAdded,
        leetcodeProblemsAdded: data.leetcodeProblemsAdded,
        warnings: data.warnings,
      });
    } catch {
      setErrorMsg("Network error during live sync.");
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Live Status Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-lg border border-hairline bg-surface p-4 space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-ink-muted">
            Dataset State
          </div>
          <div className="text-sm font-mono font-medium text-ink">
            {status.isSeed ? "Sample Seed Active" : "Live Real Data"}
          </div>
          <div className="text-[11px] font-mono tabular-nums text-ink-muted truncate">
            {status.generatedAt}
          </div>
        </div>

        <div className="rounded-lg border border-hairline bg-surface p-4 space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-ink-muted">
            GitHub Token (365d Graph)
          </div>
          <div className="text-sm font-mono font-medium text-ink">
            {status.hasGithubToken ? "Configured (Full 365d)" : "Not Set (Public 90d REST)"}
          </div>
          <div className="text-[11px] font-mono text-ink-muted">
            {status.githubStats
              ? `@${status.githubStats.username} · ${status.githubStats.publicRepos} repos`
              : "No live GitHub stats yet"}
          </div>
        </div>

        <div className="rounded-lg border border-hairline bg-surface p-4 space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-ink-muted">
            LeetCode Stats
          </div>
          <div className="text-sm font-mono font-medium text-accent-text tabular-nums">
            {status.leetcodeStats ? `${status.leetcodeStats.totalSolved} Solved` : "Not Synced"}
          </div>
          <div className="text-[11px] font-mono tabular-nums text-ink-muted">
            {status.leetcodeStats
              ? `${status.leetcodeStats.easy}E / ${status.leetcodeStats.medium}M / ${status.leetcodeStats.hard}H`
              : "Enter username below"}
          </div>
        </div>
      </div>

      {/* Handles & Sync Controls */}
      <div className="rounded-lg border border-hairline bg-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline/80 pb-3">
          <span className="text-xs font-mono text-ink-muted">
            REAL-TIME GITHUB &amp; LEETCODE SYNC
          </span>
          <Link
            href="/activity"
            target="_blank"
            className="inline-flex items-center gap-1 text-xs font-mono text-accent-text hover:underline underline-offset-4"
          >
            <span>Open /activity</span>
            <ArrowUpRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="block text-[11px] font-mono text-ink-muted">GitHub Username</label>
            <input
              type="text"
              value={ghUser}
              onChange={(e) => setGhUser(e.target.value)}
              placeholder="your-github-username"
              className="w-full px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-mono text-ink-muted">
              LeetCode Username
            </label>
            <input
              type="text"
              value={lcUser}
              onChange={(e) => setLcUser(e.target.value)}
              placeholder="your-leetcode-username"
              className="w-full px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            disabled={syncing}
            onClick={() => void runSync(false)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded border border-accent-border bg-accent-surface hover:border-accent font-mono text-xs text-accent-text transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
            <span>{syncing ? "Syncing..." : "Sync GitHub & LeetCode Now"}</span>
          </button>

          <button
            type="button"
            disabled={syncing}
            onClick={() => void runSync(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded border border-hairline bg-surface-subtle hover:border-hairline-hover font-mono text-xs text-ink-secondary hover:text-ink transition-colors disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Wipe Seed &amp; Sync Fresh</span>
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded border border-[#EF4444]/50 bg-red-50 dark:bg-red-950/20 text-xs font-mono text-red-600 dark:text-red-400">
            {errorMsg}
          </div>
        )}

        {lastReport && (
          <div className="p-3.5 rounded border border-hairline bg-surface-subtle space-y-2 text-xs font-mono">
            <div className="text-accent-text">
              Sync finished: GitHub ({lastReport.githubSynced ? `+${lastReport.githubCommitsAdded} commits` : "skipped"}), LeetCode ({lastReport.leetcodeSynced ? `+${lastReport.leetcodeProblemsAdded} problems` : "skipped"})
            </div>
            <div className="text-ink-muted tabular-nums">
              Active Days: {status.summary.activeDays} &bull; Streak: {status.summary.currentStreak}d &bull; Total Commits: {status.summary.totalCommits} &bull; Problems: {status.summary.totalProblems}
            </div>
            {lastReport.warnings.length > 0 && (
              <ul className="space-y-1 text-amber-600 dark:text-amber-400 pt-1">
                {lastReport.warnings.map((w, i) => (
                  <li key={i}>! {w}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Real-Time Webhook Guide */}
      <div className="rounded-lg border border-hairline bg-surface p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-mono text-ink-muted">
            <Webhook className="w-3.5 h-3.5 text-accent" />
            <span>INSTANT GITHUB PUSH WEBHOOK</span>
          </div>
          <span className="text-[11px] font-mono text-ink-muted">
            Secret: {status.hasWebhookSecret ? "Configured" : "Not set"}
          </span>
        </div>
        <p className="text-xs text-ink-secondary leading-relaxed">
          To make every <code className="font-mono text-ink">git push</code> update your portfolio within seconds, add a GitHub Webhook pointing to{" "}
          <code className="font-mono text-accent-text">https://your-domain/api/webhooks/github</code>{" "}
          with content type <code className="font-mono text-ink">application/json</code> and matching{" "}
          <code className="font-mono text-ink">GITHUB_WEBHOOK_SECRET</code> in your server environment. Additionally, `/activity` auto-refreshes every 15 minutes in the background.
        </p>
      </div>
    </div>
  );
}

