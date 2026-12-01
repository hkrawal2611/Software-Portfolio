"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { GardenFrontmatter } from "@/lib/mdx";
import type { GardenKind } from "@/types/activity";

type KindFilter = "all" | GardenKind;

interface GardenExplorerProps {
  entries: GardenFrontmatter[];
}

const KIND_OPTIONS: Array<{ value: KindFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "til", label: "TIL" },
  { value: "postmortem", label: "Post-Mortems" },
  { value: "note", label: "Notes" },
];

function getKindBadgeStyle(kind: GardenKind): string {
  if (kind === "postmortem") {
    return "border-hairline-hover bg-surface-elevated text-ink";
  }
  if (kind === "til") {
    return "border-accent-border bg-accent-surface text-accent-text";
  }
  return "border-hairline bg-surface-subtle text-ink-muted";
}

function getKindLabel(kind: GardenKind): string {
  if (kind === "postmortem") return "post-mortem";
  if (kind === "til") return "til";
  return "note";
}

export function GardenExplorer({ entries }: GardenExplorerProps) {
  const [query, setQuery] = useState("");
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    for (const entry of entries) {
      for (const tag of entry.tags) {
        tagSet.add(tag);
      }
    }
    return Array.from(tagSet).sort((a, b) => a.localeCompare(b));
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return entries.filter((entry) => {
      if (kindFilter !== "all" && entry.kind !== kindFilter) {
        return false;
      }

      if (selectedTag && !entry.tags.includes(selectedTag)) {
        return false;
      }

      if (normalizedQuery.length > 0) {
        const matchesTitle = entry.title.toLowerCase().includes(normalizedQuery);
        const matchesSummary = entry.summary.toLowerCase().includes(normalizedQuery);
        const matchesTag = entry.tags.some((t) => t.toLowerCase().includes(normalizedQuery));
        return matchesTitle || matchesSummary || matchesTag;
      }

      return true;
    });
  }, [entries, kindFilter, selectedTag, query]);

  const hasActiveFilters =
    query.trim().length > 0 || kindFilter !== "all" || selectedTag !== null;

  const resetFilters = () => {
    setQuery("");
    setKindFilter("all");
    setSelectedTag(null);
  };

  return (
    <div className="space-y-6">
      {/* Search + Kind Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes, post-mortems, #tags..."
            aria-label="Search garden entries"
            className="w-full pl-9 pr-8 py-2 rounded-lg border border-hairline bg-surface text-xs font-mono text-ink placeholder:text-ink-muted focus:outline-none focus:border-hairline-hover transition-colors"
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search query"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-ink-muted hover:text-ink transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div
          className="inline-flex flex-wrap items-center p-1 rounded-lg border border-hairline bg-surface self-start md:self-auto"
          role="group"
          aria-label="Filter by entry kind"
        >
          {KIND_OPTIONS.map((opt) => {
            const active = kindFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setKindFilter(opt.value)}
                className={cn(
                  "px-3 py-1 text-xs font-mono rounded-md transition-colors",
                  active
                    ? "bg-surface-elevated text-ink font-medium border border-hairline-hover/80"
                    : "text-ink-muted hover:text-ink border border-transparent"
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tag Chips Bar */}
      {allTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {allTags.map((tag) => {
            const active = selectedTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(active ? null : tag)}
                className={cn(
                  "px-2.5 py-0.5 rounded border text-[11px] font-mono transition-colors",
                  active
                    ? "border-accent-border bg-accent-surface text-accent-text"
                    : "border-hairline bg-surface text-ink-muted hover:border-hairline-hover hover:text-ink"
                )}
              >
                #{tag}
              </button>
            );
          })}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-1 px-2 py-0.5 text-[11px] font-mono text-ink-muted hover:text-ink transition-colors underline underline-offset-4"
            >
              Reset
            </button>
          )}
        </div>
      )}

      {/* Result Count Bar */}
      <div className="flex items-center justify-between text-xs font-mono text-ink-muted">
        <span>
          Showing <span className="text-ink tabular-nums">{filteredEntries.length}</span> of{" "}
          <span className="tabular-nums">{entries.length}</span> entries
        </span>
        {selectedTag && <span className="text-accent-text">tag: #{selectedTag}</span>}
      </div>

      {/* Editorial List Layout */}
      {filteredEntries.length === 0 ? (
        <div className="rounded-lg border border-hairline bg-surface px-6 py-12 text-center space-y-2">
          <p className="text-sm text-ink-secondary">No entries match the current filter.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-mono text-accent-text hover:text-accent underline underline-offset-4"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="divide-y divide-hairline/70 border-t border-b border-hairline/70">
          {filteredEntries.map((entry) => (
            <article key={entry.slug} className="py-6 flex flex-col sm:flex-row gap-3 sm:gap-8">
              {/* Left Monospace Date Column */}
              <div className="sm:w-32 shrink-0 flex sm:flex-col items-center sm:items-start gap-2 sm:gap-1 pt-0.5">
                <time
                  dateTime={entry.date}
                  className="font-mono text-xs tabular-nums text-ink-muted"
                >
                  {entry.date}
                </time>
                <span className="font-mono text-[11px] tabular-nums text-ink-muted">
                  {entry.readingTime}
                </span>
              </div>

              {/* Right Content Column */}
              <div className="flex-1 space-y-2.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/garden/${entry.slug}`}
                    className="group inline-flex items-center gap-1.5 text-base font-medium tracking-tight text-ink hover:text-accent-text transition-colors"
                  >
                    <span>{entry.title}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-ink-muted group-hover:text-accent-text transition-transform group-hover:translate-x-0.5" />
                  </Link>
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded border font-mono text-[10px] uppercase tracking-wide",
                      getKindBadgeStyle(entry.kind)
                    )}
                  >
                    {getKindLabel(entry.kind)}
                  </span>
                </div>

                <p className="text-sm text-ink-secondary leading-relaxed">{entry.summary}</p>

                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  {entry.tags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                      className={cn(
                        "px-2 py-0.5 rounded border font-mono text-[11px] transition-colors",
                        selectedTag === tag
                          ? "border-accent-border bg-accent-surface text-accent-text"
                          : "border-hairline bg-surface-subtle text-ink-muted hover:border-hairline-hover hover:text-ink"
                      )}
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
