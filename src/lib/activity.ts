import fs from "node:fs/promises";
import path from "node:path";
import { cacheLife, cacheTag } from "next/cache";
import { getAllGardenEntries } from "@/lib/mdx";
import { enumerateDateRange, parseIsoDateParts } from "@/lib/date";
import { readStoredProfileRaw } from "@/lib/profile";
import type {
  ActivityCommit,
  ActivityDataset,
  ActivityDay,
  ActivityLeetCode,
  ActivityLevel,
  ActivityNoteRef,
  ActivitySummary,
  GardenKind,
  GitHubLiveStats,
  LeetCodeDifficulty,
  LeetCodeLiveStats,
} from "@/types/activity";

export const DATA_ACTIVITY_PATH = path.join(process.cwd(), "data", "activity.json");
export const PUBLIC_ACTIVITY_PATH = path.join(process.cwd(), "public", "data", "activity.json");

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asNonNegativeInt(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return Math.floor(value);
  }
  return fallback;
}

function asActivityLevel(value: unknown): ActivityLevel {
  if (value === 0 || value === 1 || value === 2 || value === 3 || value === 4) {
    return value;
  }
  return 0;
}

function asDifficulty(value: unknown): LeetCodeDifficulty | undefined {
  if (value === "Easy" || value === "Medium" || value === "Hard") {
    return value;
  }
  return undefined;
}

function asGardenKind(value: unknown): GardenKind {
  if (value === "til" || value === "postmortem" || value === "note") {
    return value;
  }
  return "note";
}

export function maxActivityLevel(a: ActivityLevel, b: ActivityLevel): ActivityLevel {
  const m = Math.max(a, b);
  if (m >= 4) return 4;
  if (m === 3) return 3;
  if (m === 2) return 2;
  if (m === 1) return 1;
  return 0;
}

export function computeDayLevel(day: ActivityDay): ActivityLevel {
  const commitCount = day.commits.reduce((acc, c) => acc + c.count, 0);
  const score =
    commitCount +
    day.leetcode.length * 3 +
    day.til.length * 2 +
    (day.linkedNotes?.length ?? 0) * 3;

  if (score <= 0) return 0;
  if (score <= 2) return 1;
  if (score <= 5) return 2;
  if (score <= 9) return 3;
  return 4;
}

function parseCommits(raw: unknown): ActivityCommit[] {
  if (!Array.isArray(raw)) return [];
  const commits: ActivityCommit[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    const repo = asString(item.repo);
    const count = asNonNegativeInt(item.count, 0);
    if (!repo || count <= 0) continue;
    const message = typeof item.message === "string" ? item.message : undefined;
    commits.push(message ? { repo, count, message } : { repo, count });
  }
  return commits;
}

function parseLeetCode(raw: unknown): ActivityLeetCode[] {
  if (!Array.isArray(raw)) return [];
  const items: ActivityLeetCode[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    const title = asString(item.title);
    const slug = asString(item.slug);
    if (!title || !slug) continue;
    const difficulty = asDifficulty(item.difficulty);
    const topic = typeof item.topic === "string" ? item.topic : undefined;
    items.push({
      title,
      slug,
      ...(difficulty ? { difficulty } : {}),
      ...(topic ? { topic } : {}),
    });
  }
  return items;
}

function parseTil(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

function parseLinkedNotes(raw: unknown): ActivityNoteRef[] {
  if (!Array.isArray(raw)) return [];
  const notes: ActivityNoteRef[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    const slug = asString(item.slug);
    const title = asString(item.title);
    if (!slug || !title) continue;
    notes.push({
      slug,
      title,
      kind: asGardenKind(item.kind),
    });
  }
  return notes;
}

function parseGitHubStats(raw: unknown): GitHubLiveStats | undefined {
  if (!isRecord(raw)) return undefined;
  const username = asString(raw.username);
  if (!username) return undefined;
  return {
    username,
    publicRepos: asNonNegativeInt(raw.publicRepos, 0),
    followers: asNonNegativeInt(raw.followers, 0),
    ...(typeof raw.avatarUrl === "string" ? { avatarUrl: raw.avatarUrl } : {}),
  };
}

function parseLeetCodeStats(raw: unknown): LeetCodeLiveStats | undefined {
  if (!isRecord(raw)) return undefined;
  const username = asString(raw.username);
  if (!username) return undefined;
  return {
    username,
    totalSolved: asNonNegativeInt(raw.totalSolved, 0),
    easy: asNonNegativeInt(raw.easy, 0),
    medium: asNonNegativeInt(raw.medium, 0),
    hard: asNonNegativeInt(raw.hard, 0),
  };
}

export function recomputeActivitySummary(
  days: Record<string, ActivityDay>,
  rangeStart: string,
  rangeEnd: string
): ActivitySummary {
  const orderedDates = enumerateDateRange(rangeStart, rangeEnd);

  let activeDays = 0;
  let totalCommits = 0;
  let totalProblems = 0;
  let totalTils = 0;
  let longestStreak = 0;
  let runningStreak = 0;

  for (const date of orderedDates) {
    const day = days[date];
    if (!day) {
      runningStreak = 0;
      continue;
    }

    const commitsToday = day.commits.reduce((acc, c) => acc + c.count, 0);
    const problemsToday = day.leetcode.length;
    const tilsToday = day.til.length + (day.linkedNotes?.length ?? 0);
    const isActive = commitsToday > 0 || problemsToday > 0 || tilsToday > 0 || day.level > 0;

    totalCommits += commitsToday;
    totalProblems += problemsToday;
    totalTils += tilsToday;

    if (isActive) {
      activeDays += 1;
      runningStreak += 1;
      if (runningStreak > longestStreak) {
        longestStreak = runningStreak;
      }
    } else {
      runningStreak = 0;
    }
  }

  let currentStreak = 0;
  for (let i = orderedDates.length - 1; i >= 0; i--) {
    const day = days[orderedDates[i]];
    const isActive =
      Boolean(day) &&
      (day.level > 0 ||
        day.commits.length > 0 ||
        day.leetcode.length > 0 ||
        day.til.length > 0 ||
        (day.linkedNotes?.length ?? 0) > 0);

    if (isActive) {
      currentStreak += 1;
    } else if (i === orderedDates.length - 1) {
      // Allow today to have 0 activity yet without breaking yesterday's active streak
      continue;
    } else {
      break;
    }
  }

  return {
    activeDays,
    currentStreak,
    longestStreak,
    totalCommits,
    totalProblems,
    totalTils,
  };
}

export async function readActivityJsonRaw(): Promise<ActivityDataset> {
  const fallback: ActivityDataset = {
    generatedAt: "2026-11-24T00:00:00.000Z",
    rangeStart: "2025-11-25",
    rangeEnd: "2026-11-24",
    isSeed: true,
    summary: {
      activeDays: 0,
      currentStreak: 0,
      longestStreak: 0,
      totalCommits: 0,
      totalProblems: 0,
      totalTils: 0,
    },
    days: {},
  };

  let rawJson: unknown = null;
  try {
    const fileContents = await fs.readFile(
      path.join(process.cwd(), "data", "activity.json"),
      "utf-8"
    );
    rawJson = JSON.parse(fileContents) as unknown;
  } catch {
    try {
      const fallbackContents = await fs.readFile(
        path.join(process.cwd(), "public", "data", "activity.json"),
        "utf-8"
      );
      rawJson = JSON.parse(fallbackContents) as unknown;
    } catch {
      rawJson = null;
    }
  }

  if (!isRecord(rawJson)) {
    return fallback;
  }

  const rangeStart = asString(rawJson.rangeStart, fallback.rangeStart);
  const rangeEnd = asString(rawJson.rangeEnd, fallback.rangeEnd);
  const generatedAt = asString(rawJson.generatedAt, fallback.generatedAt);
  const githubStats = parseGitHubStats(rawJson.githubStats);
  const leetcodeStats = parseLeetCodeStats(rawJson.leetcodeStats);
  const isSeed =
    typeof rawJson.isSeed === "boolean"
      ? rawJson.isSeed
      : !githubStats && !leetcodeStats;

  const days: Record<string, ActivityDay> = {};
  if (isRecord(rawJson.days)) {
    for (const [dateKey, rawDay] of Object.entries(rawJson.days)) {
      if (!isRecord(rawDay) || !parseIsoDateParts(dateKey)) continue;
      const day: ActivityDay = {
        date: asString(rawDay.date, dateKey),
        level: asActivityLevel(rawDay.level),
        commits: parseCommits(rawDay.commits),
        leetcode: parseLeetCode(rawDay.leetcode),
        til: parseTil(rawDay.til),
        linkedNotes: parseLinkedNotes(rawDay.linkedNotes),
        ...(typeof rawDay.focus === "string" && rawDay.focus.trim().length > 0
          ? { focus: rawDay.focus }
          : {}),
      };
      days[dateKey] = day;
    }
  }

  return {
    generatedAt,
    rangeStart,
    rangeEnd,
    isSeed,
    ...(githubStats ? { githubStats } : {}),
    ...(leetcodeStats ? { leetcodeStats } : {}),
    summary: recomputeActivitySummary(days, rangeStart, rangeEnd),
    days,
  };
}

export async function mergeGardenIntoDataset(dataset: ActivityDataset): Promise<ActivityDataset> {
  const days = { ...dataset.days };
  const gardenEntries = await getAllGardenEntries();

  for (const entry of gardenEntries) {
    const dateKey = entry.frontmatter.date;
    if (!parseIsoDateParts(dateKey)) continue;

    const noteRef: ActivityNoteRef = {
      slug: entry.frontmatter.slug,
      title: entry.frontmatter.title,
      kind: entry.frontmatter.kind,
    };

    const existing = days[dateKey];
    if (existing) {
      const linkedNotes = existing.linkedNotes ? [...existing.linkedNotes] : [];
      if (!linkedNotes.some((n) => n.slug === noteRef.slug)) {
        linkedNotes.push(noteRef);
      }
      const updatedDay: ActivityDay = {
        ...existing,
        linkedNotes,
      };
      updatedDay.level = maxActivityLevel(updatedDay.level, computeDayLevel(updatedDay));
      days[dateKey] = updatedDay;
    } else if (dateKey >= dataset.rangeStart && dateKey <= dataset.rangeEnd) {
      const createdDay: ActivityDay = {
        date: dateKey,
        level: 2,
        commits: [],
        leetcode: [],
        til: [],
        linkedNotes: [noteRef],
        focus: "Technical Writing",
      };
      createdDay.level = computeDayLevel(createdDay);
      days[dateKey] = createdDay;
    }
  }

  return {
    ...dataset,
    summary: recomputeActivitySummary(days, dataset.rangeStart, dataset.rangeEnd),
    days,
  };
}

export async function getActivityDataset(): Promise<ActivityDataset> {
  "use cache";
  cacheTag("activity");
  cacheLife("minutes");

  let dataset = await readActivityJsonRaw();
  const storedProfile = await readStoredProfileRaw();
  const hasLiveHandles = Boolean(
    storedProfile.identity.handles.githubUsername ||
      storedProfile.identity.handles.leetcodeUsername
  );

  if (hasLiveHandles) {
    const parsedTime = Date.parse(dataset.generatedAt);
    const isStale = Number.isNaN(parsedTime) || Date.now() - parsedTime > 15 * 60 * 1000;

    if (dataset.isSeed || isStale) {
      try {
        const { syncLiveActivity } = await import("@/lib/live-sync");
        const result = await syncLiveActivity({
          resetSeed: Boolean(dataset.isSeed),
        });
        dataset = result.dataset;
      } catch {
        // Keep cached/stored snapshot if live sync fails
      }
    }
  }

  return mergeGardenIntoDataset(dataset);
}
