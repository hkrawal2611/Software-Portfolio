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
    return "border-zinc-700 bg-zinc-900 text-zinc-200";
  }
  if (kind === "til") {
    return "border-emerald-900/50 bg-emerald-950/30 text-emerald-400";
  }
  return "border-zinc-800 bg-zinc-900/80 text-zinc-400";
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
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes, post-mortems, #tags..."
            aria-label="Search garden entries"
            className="w-full pl-9 pr-8 py-2 rounded-lg border border-zinc-800 bg-[#111113] text-xs font-mono text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-600 transition-colors"
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search query"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-zinc-500 hover:text-zinc-200 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div
          className="inline-flex flex-wrap items-center p-1 rounded-lg border border-zinc-800 bg-[#111113] self-start md:self-auto"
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
                    ? "bg-zinc-800 text-zinc-100 font-medium border border-zinc-700/60"
                    : "text-zinc-400 hover:text-zinc-200 border border-transparent"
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
                    ? "border-emerald-800/70 bg-emerald-950/40 text-emerald-400"
                    : "border-zinc-800 bg-[#111113] text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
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
              className="ml-1 px-2 py-0.5 text-[11px] font-mono text-zinc-500 hover:text-zinc-200 transition-colors underline underline-offset-4"
            >
              Reset
            </button>
          )}
        </div>
      )}

      {/* Result Count Bar */}
      <div className="flex items-center justify-between text-xs font-mono text-zinc-500">
        <span>
          Showing <span className="text-zinc-300 tabular-nums">{filteredEntries.length}</span> of{" "}
          <span className="tabular-nums">{entries.length}</span> entries
        </span>
        {selectedTag && (
          <span className="text-emerald-400">tag: #{selectedTag}</span>
        )}
      </div>

      {/* Editorial List Layout */}
      {filteredEntries.length === 0 ? (
        <div className="rounded-lg border border-zinc-800 bg-[#111113] px-6 py-12 text-center space-y-2">
          <p className="text-sm text-zinc-300">No entries match the current filter.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-mono text-emerald-400 hover:text-emerald-300 underline underline-offset-4"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="divide-y divide-zinc-800/70 border-t border-b border-zinc-800/70">
          {filteredEntries.map((entry) => (
            <article key={entry.slug} className="py-6 flex flex-col sm:flex-row gap-3 sm:gap-8">
              {/* Left Monospace Date Column */}
              <div className="sm:w-32 shrink-0 flex sm:flex-col items-center sm:items-start gap-2 sm:gap-1 pt-0.5">
                <time
                  dateTime={entry.date}
                  className="font-mono text-xs tabular-nums text-zinc-500"
                >
                  {entry.date}
                </time>
                <span className="font-mono text-[11px] tabular-nums text-zinc-600">
                  {entry.readingTime}
                </span>
              </div>

              {/* Right Content Column */}
              <div className="flex-1 space-y-2.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/garden/${entry.slug}`}
                    className="group inline-flex items-center gap-1.5 text-base font-medium tracking-tight text-zinc-100 hover:text-emerald-400 transition-colors"
                  >
                    <span>{entry.title}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-emerald-400 transition-transform group-hover:translate-x-0.5" />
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

                <p className="text-sm text-zinc-400 leading-relaxed">{entry.summary}</p>

                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  {entry.tags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                      className={cn(
                        "px-2 py-0.5 rounded border font-mono text-[11px] transition-colors",
                        selectedTag === tag
                          ? "border-emerald-800/70 bg-emerald-950/40 text-emerald-400"
                          : "border-zinc-800/80 bg-zinc-950/60 text-zinc-500 hover:border-zinc-700 hover:text-zinc-300"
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

