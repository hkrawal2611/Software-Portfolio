"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { formatReadableUtcDate, type CalendarWeek, type MonthLabel } from "@/lib/date";
import type { ActivityDay, ActivityLevel } from "@/types/activity";

export type ActivityFilter = "all" | "commits" | "leetcode" | "til";

interface ActivityHeatmapProps {
  weeks: CalendarWeek[];
  monthLabels: MonthLabel[];
  days: Record<string, ActivityDay>;
  filter: ActivityFilter;
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

const LEVEL_COLORS: Record<ActivityLevel, string> = {
  0: "#18181B",
  1: "#064E3B",
  2: "#047857",
  3: "#10B981",
  4: "#34D399",
};

const WEEKDAY_ROWS: Array<{ rowIndex: number; label: string }> = [
  { rowIndex: 1, label: "Mon" },
  { rowIndex: 3, label: "Wed" },
  { rowIndex: 5, label: "Fri" },
];

export function getFilteredLevel(
  day: ActivityDay | undefined,
  filter: ActivityFilter
): ActivityLevel {
  if (!day) return 0;

  if (filter === "all") {
    return day.level;
  }

  if (filter === "commits") {
    const count = day.commits.reduce((acc, c) => acc + c.count, 0);
    if (count <= 0) return 0;
    if (count === 1) return 1;
    if (count <= 3) return 2;
    if (count <= 5) return 3;
    return 4;
  }

  if (filter === "leetcode") {
    const count = day.leetcode.length;
    if (count <= 0) return 0;
    if (count === 1) return 2;
    if (count === 2) return 3;
    return 4;
  }

  // "til" covers TIL snippets & Garden notes
  const count = day.til.length + (day.linkedNotes?.length ?? 0);
  if (count <= 0) return 0;
  if (count === 1) return 2;
  return 4;
}

function summarizeDayCounts(day: ActivityDay | undefined): string {
  if (!day) return "No activity";
  const commitCount = day.commits.reduce((acc, c) => acc + c.count, 0);
  const lcCount = day.leetcode.length;
  const noteCount = day.til.length + (day.linkedNotes?.length ?? 0);

  const parts: string[] = [];
  if (commitCount > 0) parts.push(`${commitCount} commit${commitCount === 1 ? "" : "s"}`);
  if (lcCount > 0) parts.push(`${lcCount} problem${lcCount === 1 ? "" : "s"}`);
  if (noteCount > 0) parts.push(`${noteCount} note${noteCount === 1 ? "" : "s"}`);
  return parts.length > 0 ? parts.join(" · ") : "No activity";
}

interface HoveredInfo {
  date: string;
  weekIndex: number;
  dayIndex: number;
}

export function ActivityHeatmap({
  weeks,
  monthLabels,
  days,
  filter,
  selectedDate,
  onSelectDate,
}: ActivityHeatmapProps) {
  const [hovered, setHovered] = useState<HoveredInfo | null>(null);

  const hoveredDay = hovered ? days[hovered.date] : undefined;

  return (
    <div className="rounded-lg border border-zinc-800 bg-[#111113] p-4 sm:p-6 space-y-4">
      {/* Top Status / Hover Readout */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono">
        <span className="text-zinc-400">
          52-Week Contribution Matrix
        </span>
        <span className="text-zinc-500 tabular-nums min-h-[1rem]">
          {hovered ? (
            <>
              <span className="text-zinc-200">{hovered.date}</span>
              <span className="text-zinc-700"> &bull; </span>
              <span className="text-emerald-400">{summarizeDayCounts(hoveredDay)}</span>
            </>
          ) : (
            "Click any cell to inspect day telemetry"
          )}
        </span>
      </div>

      {/* Horizontal Scrollable Matrix */}
      <div className="overflow-x-auto pb-2">
        <div className="inline-block min-w-max">
          {/* Month Labels Row */}
          <div className="flex items-center mb-1.5 pl-8 relative h-4">
            {monthLabels.map((m) => (
              <span
                key={`${m.label}-${m.weekIndex}`}
                className="absolute text-[10px] font-mono text-zinc-500 select-none"
                style={{ left: `${32 + m.weekIndex * 15}px` }}
              >
                {m.label}
              </span>
            ))}
          </div>

          {/* Grid Body: Weekday Labels + 53 Week Columns */}
          <div className="flex items-start gap-2">
            {/* Weekday Labels (Mon, Wed, Fri) */}
            <div className="grid grid-rows-7 gap-[3px] w-6 text-[10px] font-mono text-zinc-500 select-none">
              {Array.from({ length: 7 }, (_, rowIndex) => {
                const match = WEEKDAY_ROWS.find((w) => w.rowIndex === rowIndex);
                return (
                  <div key={rowIndex} className="h-[12px] flex items-center justify-end pr-1">
                    {match ? match.label : ""}
                  </div>
                );
              })}
            </div>

            {/* Week Columns */}
            <div className="flex gap-[3px] relative">
              {weeks.map((week, weekIndex) => (
                <div key={weekIndex} className="grid grid-rows-7 gap-[3px]">
                  {week.days.map((date, dayIndex) => {
                    if (!date) {
                      return (
                        <div
                          key={`empty-${weekIndex}-${dayIndex}`}
                          className="w-[12px] h-[12px]"
                          aria-hidden="true"
                        />
                      );
                    }

                    const day = days[date];
                    const level = getFilteredLevel(day, filter);
                    const isSelected = date === selectedDate;
                    const isHovered = hovered?.date === date;
                    const summaryText = summarizeDayCounts(day);

                    return (
                      <div key={date} className="relative">
                        <button
                          type="button"
                          onClick={() => onSelectDate(date)}
                          onMouseEnter={() => setHovered({ date, weekIndex, dayIndex })}
                          onMouseLeave={() => setHovered(null)}
                          onFocus={() => setHovered({ date, weekIndex, dayIndex })}
                          onBlur={() => setHovered(null)}
                          aria-label={`${formatReadableUtcDate(date)}: ${summaryText}`}
                          aria-pressed={isSelected}
                          style={{ backgroundColor: LEVEL_COLORS[level] }}
                          className={cn(
                            "block w-[12px] h-[12px] rounded-[2px] border transition-colors focus:outline-none",
                            level === 0 ? "border-zinc-800/80" : "border-transparent",
                            isSelected
                              ? "ring-1 ring-zinc-100 ring-offset-1 ring-offset-[#111113]"
                              : "hover:border-zinc-400/70"
                          )}
                        />

                        {isHovered && (
                          <div
                            role="tooltip"
                            className={cn(
                              "pointer-events-none absolute z-30 whitespace-nowrap rounded border border-zinc-700 bg-[#09090B] px-2.5 py-1 text-[11px] font-mono text-zinc-200",
                              dayIndex <= 1 ? "top-full mt-2" : "bottom-full mb-2",
                              weekIndex < 7
                                ? "left-0"
                                : weekIndex > weeks.length - 9
                                  ? "right-0"
                                  : "left-1/2 -translate-x-1/2"
                            )}
                          >
                            <span className="tabular-nums text-zinc-400">{date}</span>
                            <span className="text-zinc-600"> &bull; </span>
                            <span className="text-zinc-100">{summaryText}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Legend Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-800/60 text-[11px] font-mono text-zinc-500">
        <span>Active filter: <span className="text-zinc-300">{filter}</span></span>
        <div className="flex items-center gap-1.5">
          <span>Less</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              style={{ backgroundColor: LEVEL_COLORS[lvl] }}
              className={cn(
                "w-[11px] h-[11px] rounded-[2px]",
                lvl === 0 ? "border border-zinc-800" : ""
              )}
              aria-hidden="true"
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
