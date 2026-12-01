export interface ActivityCommit {
  repo: string;
  count: number;
  message?: string;
}

export type LeetCodeDifficulty = "Easy" | "Medium" | "Hard";

export interface ActivityLeetCode {
  title: string;
  slug: string;
  difficulty?: LeetCodeDifficulty;
  topic?: string;
}

export type GardenKind = "til" | "postmortem" | "note";

export interface ActivityNoteRef {
  slug: string;
  title: string;
  kind: GardenKind;
}

export type ActivityLevel = 0 | 1 | 2 | 3 | 4;

export interface ActivityDay {
  date: string;
  level: ActivityLevel;
  commits: ActivityCommit[];
  leetcode: ActivityLeetCode[];
  til: string[];
  linkedNotes?: ActivityNoteRef[];
  focus?: string;
}

export interface ActivitySummary {
  activeDays: number;
  currentStreak: number;
  longestStreak: number;
  totalCommits: number;
  totalProblems: number;
  totalTils: number;
}

export interface GitHubLiveStats {
  username: string;
  publicRepos: number;
  followers: number;
  avatarUrl?: string;
}

export interface LeetCodeLiveStats {
  username: string;
  totalSolved: number;
  easy: number;
  medium: number;
  hard: number;
}

export interface ActivityDataset {
  generatedAt: string;
  rangeStart: string;
  rangeEnd: string;
  isSeed?: boolean;
  summary: ActivitySummary;
  githubStats?: GitHubLiveStats;
  leetcodeStats?: LeetCodeLiveStats;
  days: Record<string, ActivityDay>;
}
