"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { buildCalendarMatrix, enumerateDateRange } from "@/lib/date";
import type { ActivityDataset } from "@/types/activity";
import { ActivityHeatmap, getFilteredLevel, type ActivityFilter } from "./ActivityHeatmap";
import { DayInspector } from "./DayInspector";

interface ActivityDashboardProps {
  dataset: ActivityDataset;
}

const FILTER_OPTIONS: Array<{ value: ActivityFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "commits", label: "Commits" },
  { value: "leetcode", label: "LeetCode" },
  { value: "til", label: "TIL & Notes" },
];

export function ActivityDashboard({ dataset }: ActivityDashboardProps) {
  const orderedDates = useMemo(
    () => enumerateDateRange(dataset.rangeStart, dataset.rangeEnd),
    [dataset.rangeStart, dataset.rangeEnd]
  );

  const initialSelectedDate = useMemo(() => {
    for (let i = orderedDates.length - 1; i >= 0; i--) {
      const date = orderedDates[i];
      const day = dataset.days[date];
      if (
        day &&
        (day.level > 0 ||
          day.commits.length > 0 ||
          day.leetcode.length > 0 ||
          day.til.length > 0 ||
          (day.linkedNotes?.length ?? 0) > 0)
      ) {
        return date;
      }
    }
    return dataset.rangeEnd;
  }, [orderedDates, dataset.days, dataset.rangeEnd]);

  const [filter, setFilter] = useState<ActivityFilter>("all");
  const [selectedDate, setSelectedDate] = useState<string>(initialSelectedDate);

  const { weeks, monthLabels } = useMemo(
    () => buildCalendarMatrix(dataset.rangeStart, dataset.rangeEnd),
    [dataset.rangeStart, dataset.rangeEnd]
  );

  const handleFilterChange = (nextFilter: ActivityFilter) => {
    setFilter(nextFilter);
    // If current selected date has no entries for the chosen filter, jump to the most recent matching date
    const currentDay = dataset.days[selectedDate];
    if (getFilteredLevel(currentDay, nextFilter) === 0) {
      for (let i = orderedDates.length - 1; i >= 0; i--) {
        const d = orderedDates[i];
        if (getFilteredLevel(dataset.days[d], nextFilter) > 0) {
          setSelectedDate(d);
          break;
        }
      }
    }
  };

  const telemetryCards = [
    {
      label: "Active Days",
      value: String(dataset.summary.activeDays),
      sub: `of ${orderedDates.length}d window`,
    },
    {
      label: "Current Streak",
      value: `${dataset.summary.currentStreak}d`,
      sub: `best ${dataset.summary.longestStreak}d`,
    },
    {
      label: "Commits",
      value: String(dataset.summary.totalCommits),
      sub: "across repositories",
    },
    {
      label: "Problems Solved",
      value: String(dataset.summary.totalProblems),
      sub: `${dataset.summary.totalTils} TIL & notes`,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Monospace Telemetry Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {telemetryCards.map((card) => (
          <div
            key={card.label}
            className="rounded-lg border border-zinc-800 bg-[#111113] p-4 space-y-1"
          >
            <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
              {card.label}
            </div>
            <div className="text-xl sm:text-2xl font-mono font-semibold tabular-nums text-zinc-50">
              {card.value}
            </div>
            <div className="text-[11px] font-mono tabular-nums text-zinc-500">{card.sub}</div>
          </div>
        ))}
      </div>

      {/* Filter Pills + Window Meta */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          className="inline-flex flex-wrap items-center p-1 rounded-lg border border-zinc-800 bg-[#111113] self-start"
          role="group"
          aria-label="Filter activity type"
        >
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleFilterChange(opt.value)}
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

        <div className="text-xs font-mono tabular-nums text-zinc-500">
          {dataset.rangeStart} &rarr; {dataset.rangeEnd}
        </div>
      </div>

      {/* 52-Week Heatmap */}
      <ActivityHeatmap
        weeks={weeks}
        monthLabels={monthLabels}
        days={dataset.days}
        filter={filter}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
      />

      {/* Day Inspector Panel */}
      <DayInspector selectedDate={selectedDate} day={dataset.days[selectedDate]} />
    </div>
  );
}

