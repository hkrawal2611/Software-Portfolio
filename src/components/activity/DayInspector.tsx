"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calendar,
  Code2,
  GitCommitHorizontal,
  Terminal,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatReadableUtcDate } from "@/lib/date";
import type { ActivityDay, GardenKind, LeetCodeDifficulty } from "@/types/activity";

interface DayInspectorProps {
  selectedDate: string;
  day: ActivityDay | undefined;
}

function getDifficultyBadgeClass(difficulty: LeetCodeDifficulty | undefined): string {
  if (difficulty === "Easy") {
    return "border-accent-border bg-accent-surface text-accent-text";
  }
  if (difficulty === "Medium") {
    return "border-hairline-hover bg-surface-elevated text-ink";
  }
  if (difficulty === "Hard") {
    return "border-hairline-hover bg-canvas text-ink font-semibold";
  }
  return "border-hairline bg-surface-elevated text-ink-muted";
}

function getKindLabel(kind: GardenKind): string {
  if (kind === "postmortem") return "postmortem";
  if (kind === "til") return "til";
  return "note";
}

export function DayInspector({ selectedDate, day }: DayInspectorProps) {
  const readableDate = formatReadableUtcDate(selectedDate);
  const commits = day?.commits ?? [];
  const leetcode = day?.leetcode ?? [];
  const tils = day?.til ?? [];
  const linkedNotes = day?.linkedNotes ?? [];

  const totalCommits = commits.reduce((acc, c) => acc + c.count, 0);
  const hasAnyActivity =
    commits.length > 0 || leetcode.length > 0 || tils.length > 0 || linkedNotes.length > 0;

  return (
    <section
      aria-label="Selected Day Inspector"
      className="rounded-lg border border-hairline bg-surface overflow-hidden"
    >
      {/* Inspector Header */}
      <div className="px-5 py-4 border-b border-hairline/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 font-mono text-xs text-ink tabular-nums">
            <Calendar className="w-3.5 h-3.5 text-accent" />
            <span className="font-medium">{selectedDate}</span>
          </div>
          <span className="text-xs text-ink-muted font-mono">{readableDate}</span>
          {day?.focus && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-hairline bg-surface-subtle text-[11px] font-mono text-accent-text">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              {day.focus}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums text-ink-muted">
          <span>{totalCommits} commits</span>
          <span className="text-hairline-hover">&bull;</span>
          <span>{leetcode.length} leetcode</span>
          <span className="text-hairline-hover">&bull;</span>
          <span>{tils.length + linkedNotes.length} notes</span>
        </div>
      </div>

      {/* Body */}
      {!hasAnyActivity ? (
        <div className="px-5 py-12 flex flex-col items-center justify-center text-center space-y-2">
          <Terminal className="w-4 h-4 text-ink-muted" />
          <p className="text-sm text-ink-secondary font-medium">No logged activity on this day</p>
          <p className="text-xs font-mono text-ink-muted">
            Select any emerald cell on the grid to inspect commits, problems, or TIL logs.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-hairline/70">
          {/* Commits & Repositories */}
          {commits.length > 0 && (
            <div className="p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-ink-muted">
                <GitCommitHorizontal className="w-3.5 h-3.5 text-accent" />
                <span>Commits &amp; Repositories</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {commits.map((commit, idx) => (
                  <div
                    key={`${commit.repo}-${idx}`}
                    className="p-3.5 rounded-md border border-hairline/90 bg-surface-subtle space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-medium text-ink truncate">
                        {commit.repo}
                      </span>
                      <span className="shrink-0 px-2 py-0.5 rounded bg-accent-surface border border-accent-border font-mono text-[11px] tabular-nums text-accent-text">
                        +{commit.count} {commit.count === 1 ? "commit" : "commits"}
                      </span>
                    </div>
                    {commit.message && (
                      <p className="text-xs text-ink-secondary leading-relaxed font-mono">
                        {commit.message}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* LeetCode Solved */}
          {leetcode.length > 0 && (
            <div className="p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-ink-muted">
                <Code2 className="w-3.5 h-3.5 text-accent" />
                <span>LeetCode Solved</span>
              </div>
              <div className="space-y-2">
                {leetcode.map((problem) => (
                  <a
                    key={problem.slug}
                    href={`https://leetcode.com/problems/${problem.slug}/`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-md border border-hairline/90 bg-surface-subtle hover:border-hairline-hover transition-colors"
                  >
                    <div className="flex items-center gap-2 text-sm text-ink group-hover:text-accent-text transition-colors">
                      <span>{problem.title}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-ink-muted group-hover:text-accent-text transition-colors" />
                    </div>
                    <div className="flex items-center gap-2 font-mono text-[11px]">
                      {problem.topic && (
                        <span className="px-2 py-0.5 rounded bg-surface-elevated border border-hairline text-ink-secondary">
                          {problem.topic}
                        </span>
                      )}
                      {problem.difficulty && (
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded border",
                            getDifficultyBadgeClass(problem.difficulty)
                          )}
                        >
                          {problem.difficulty}
                        </span>
                      )}
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Daily TIL / Micro-Log & Linked Garden Notes */}
          {(tils.length > 0 || linkedNotes.length > 0) && (
            <div className="p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-ink-muted">
                <BookOpen className="w-3.5 h-3.5 text-accent" />
                <span>Daily TIL &amp; Garden Notes</span>
              </div>

              {linkedNotes.length > 0 && (
                <div className="space-y-2">
                  {linkedNotes.map((note) => (
                    <Link
                      key={note.slug}
                      href={`/garden/${note.slug}`}
                      className="group flex items-center justify-between gap-3 p-3 rounded-md border border-accent-border bg-accent-surface hover:border-accent transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="shrink-0 px-2 py-0.5 rounded bg-surface border border-hairline font-mono text-[10px] uppercase text-accent-text">
                          {getKindLabel(note.kind)}
                        </span>
                        <span className="text-xs sm:text-sm font-medium text-ink group-hover:text-accent-text transition-colors truncate">
                          {note.title}
                        </span>
                      </div>
                      <span className="shrink-0 inline-flex items-center gap-1 font-mono text-xs text-accent-text">
                        <span>Read</span>
                        <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </Link>
                  ))}
                </div>
              )}

              {tils.length > 0 && (
                <ul className="space-y-2 pt-1">
                  {tils.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-xs text-ink-secondary leading-relaxed"
                    >
                      <span className="font-mono text-accent mt-0.5">&gt;</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
