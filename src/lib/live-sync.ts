import fs from "node:fs/promises";
import path from "node:path";
import { addDaysIso, parseIsoDateParts } from "@/lib/date";
import { readStoredProfileRaw } from "@/lib/profile";
import {
  computeDayLevel,
  DATA_ACTIVITY_PATH,
  maxActivityLevel,
  mergeGardenIntoDataset,
  PUBLIC_ACTIVITY_PATH,
  readActivityJsonRaw,
  recomputeActivitySummary,
} from "@/lib/activity";
import type {
  ActivityDataset,
  ActivityDay,
  GitHubLiveStats,
  LeetCodeDifficulty,
  LeetCodeLiveStats,
} from "@/types/activity";

export interface SyncReport {
  dataset: ActivityDataset;
  githubSynced: boolean;
  leetcodeSynced: boolean;
  githubCommitsAdded: number;
  leetcodeProblemsAdded: number;
  warnings: string[];
}

function formatUtcIso(epochMs: number): string {
  const dt = new Date(epochMs);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function ensureDay(days: Record<string, ActivityDay>, date: string): ActivityDay {
  if (!days[date]) {
    days[date] = {
      date,
      level: 0,
      commits: [],
      leetcode: [],
      til: [],
      linkedNotes: [],
    };
  }
  return days[date];
}

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

async function fetchGitHubLive(
  username: string,
  days: Record<string, ActivityDay>,
  rangeStart: string,
  rangeEnd: string
): Promise<{
  stats?: GitHubLiveStats;
  commitsAdded: number;
  warning?: string;
}> {
  const token = (process.env.GITHUB_TOKEN || process.env.GH_PAT || "").trim();
  const baseHeaders: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "software-portfolio-live-sync",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  let stats: GitHubLiveStats | undefined;
  let commitsAdded = 0;

  try {
    // 1. Fetch profile metadata
    const userRes = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
      headers: baseHeaders,
      signal: AbortSignal.timeout(5000),
    });
    if (userRes.ok) {
      const userJson: unknown = await userRes.json();
      if (isRecord(userJson)) {
        stats = {
          username,
          publicRepos: typeof userJson.public_repos === "number" ? userJson.public_repos : 0,
          followers: typeof userJson.followers === "number" ? userJson.followers : 0,
          ...(typeof userJson.avatar_url === "string" ? { avatarUrl: userJson.avatar_url } : {}),
        };
      }
    }

    // 2. If GITHUB_TOKEN is available, pull full 365-day GraphQL contributions + repo counts
    if (token) {
      const query = `
        query ($username: String!, $from: DateTime!, $to: DateTime!) {
          user(login: $username) {
            contributionsCollection(from: $from, to: $to) {
              contributionCalendar {
                weeks {
                  contributionDays {
                    date
                    contributionCount
                  }
                }
              }
              commitContributionsByRepository(maxRepositories: 30) {
                repository {
                  name
                }
                contributions(first: 25) {
                  nodes {
                    occurredAt
                    commitCount
                  }
                }
              }
            }
          }
        }
      `;

      const gqlRes = await fetch("https://api.github.com/graphql", {
        method: "POST",
        headers: {
          ...baseHeaders,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query,
          variables: {
            username,
            from: `${rangeStart}T00:00:00Z`,
            to: `${rangeEnd}T23:59:59Z`,
          },
        }),
        signal: AbortSignal.timeout(6000),
      });

      if (gqlRes.ok) {
        const gqlJson: unknown = await gqlRes.json();
        if (isRecord(gqlJson) && isRecord(gqlJson.data) && isRecord(gqlJson.data.user)) {
          const collection = gqlJson.data.user.contributionsCollection;
          if (isRecord(collection)) {
            const byRepo = Array.isArray(collection.commitContributionsByRepository)
              ? collection.commitContributionsByRepository
              : [];

            for (const entry of byRepo) {
              if (!isRecord(entry) || !isRecord(entry.repository)) continue;
              const repoName =
                typeof entry.repository.name === "string" ? entry.repository.name : "";
              if (!repoName) continue;

              const nodes =
                isRecord(entry.contributions) && Array.isArray(entry.contributions.nodes)
                  ? entry.contributions.nodes
                  : [];

              for (const node of nodes) {
                if (!isRecord(node)) continue;
                const occurredAt =
                  typeof node.occurredAt === "string" ? node.occurredAt.slice(0, 10) : "";
                const count = typeof node.commitCount === "number" ? node.commitCount : 0;
                if (!parseIsoDateParts(occurredAt) || count <= 0) continue;

                const day = ensureDay(days, occurredAt);
                const idx = day.commits.findIndex((c) => c.repo === repoName);
                if (idx >= 0) {
                  day.commits[idx].count = Math.max(day.commits[idx].count, count);
                } else {
                  day.commits.push({ repo: repoName, count });
                  commitsAdded += count;
                }
              }
            }

            // Fill remaining calendar days with contributions if not represented by repo commits
            const weeks =
              isRecord(collection.contributionCalendar) &&
              Array.isArray(collection.contributionCalendar.weeks)
                ? collection.contributionCalendar.weeks
                : [];
            for (const week of weeks) {
              if (!isRecord(week) || !Array.isArray(week.contributionDays)) continue;
              for (const cDay of week.contributionDays) {
                if (!isRecord(cDay)) continue;
                const date = typeof cDay.date === "string" ? cDay.date : "";
                const count =
                  typeof cDay.contributionCount === "number" ? cDay.contributionCount : 0;
                if (!parseIsoDateParts(date) || count <= 0) continue;
                const day = ensureDay(days, date);
                if (day.commits.length === 0) {
                  day.commits.push({ repo: "github-contributions", count });
                  commitsAdded += count;
                }
              }
            }
          }
        }
      }
    }

    // 3. Always fetch public events REST API (works without token + attaches real commit messages!)
    const eventsRes = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/events/public?per_page=100`,
      {
        headers: baseHeaders,
        signal: AbortSignal.timeout(5000),
      }
    );

    if (eventsRes.ok) {
      const eventsJson: unknown = await eventsRes.json();
      if (Array.isArray(eventsJson)) {
        for (const ev of eventsJson) {
          if (!isRecord(ev) || ev.type !== "PushEvent") continue;
          const date = typeof ev.created_at === "string" ? ev.created_at.slice(0, 10) : "";
          if (!parseIsoDateParts(date)) continue;

          const rawRepo =
            isRecord(ev.repo) && typeof ev.repo.name === "string" ? ev.repo.name : "";
          const repoName = rawRepo.includes("/")
            ? rawRepo.startsWith(`${username}/`)
              ? rawRepo.slice(username.length + 1)
              : rawRepo
            : rawRepo;
          if (!repoName) continue;

          const payload = isRecord(ev.payload) ? ev.payload : {};
          const commitsList = Array.isArray(payload.commits) ? payload.commits : [];
          const count =
            typeof payload.size === "number" && payload.size > 0
              ? payload.size
              : Math.max(1, commitsList.length);

          let latestMessage: string | undefined;
          for (let i = commitsList.length - 1; i >= 0; i--) {
            const c = commitsList[i];
            if (isRecord(c) && typeof c.message === "string" && c.message.trim().length > 0) {
              latestMessage = c.message.split("\n")[0].trim();
              break;
            }
          }

          const day = ensureDay(days, date);
          const idx = day.commits.findIndex((c) => c.repo === repoName);
          if (idx >= 0) {
            day.commits[idx].count = Math.max(day.commits[idx].count, count);
            if (latestMessage && !day.commits[idx].message) {
              day.commits[idx].message = latestMessage;
            }
          } else {
            day.commits.push({
              repo: repoName,
              count,
              ...(latestMessage ? { message: latestMessage } : {}),
            });
            commitsAdded += count;
          }
        }
      }
    } else if (!token) {
      return {
        stats,
        commitsAdded,
        warning: `GitHub public events returned HTTP ${eventsRes.status}.`,
      };
    }

    return { stats, commitsAdded };
  } catch (err) {
    return {
      stats,
      commitsAdded,
      warning: `GitHub sync failed: ${err instanceof Error ? err.message : "unknown error"}`,
    };
  }
}

async function fetchLeetCodeQuestionMeta(
  titleSlug: string
): Promise<{ difficulty?: LeetCodeDifficulty; topic?: string }> {
  try {
    const res = await fetch("https://leetcode.com/graphql", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Referer: "https://leetcode.com",
        "User-Agent": "software-portfolio-live-sync",
      },
      body: JSON.stringify({
        query: `
          query questionMeta($titleSlug: String!) {
            question(titleSlug: $titleSlug) {
              difficulty
              topicTags {
                name
              }
            }
          }
        `,
        variables: { titleSlug },
      }),
      signal: AbortSignal.timeout(3500),
    });

    if (!res.ok) return {};
    const json: unknown = await res.json();
    if (!isRecord(json) || !isRecord(json.data) || !isRecord(json.data.question)) return {};
    const q = json.data.question;
    const diff =
      q.difficulty === "Easy" || q.difficulty === "Medium" || q.difficulty === "Hard"
        ? q.difficulty
        : undefined;
    const topicTags = Array.isArray(q.topicTags) ? q.topicTags : [];
    const firstTopic =
      topicTags.length > 0 && isRecord(topicTags[0]) && typeof topicTags[0].name === "string"
        ? topicTags[0].name
        : undefined;
    return { difficulty: diff, topic: firstTopic };
  } catch {
    return {};
  }
}

async function fetchLeetCodeLive(
  username: string,
  days: Record<string, ActivityDay>
): Promise<{
  stats?: LeetCodeLiveStats;
  problemsAdded: number;
  warning?: string;
}> {
  const headers = {
    "Content-Type": "application/json",
    Referer: "https://leetcode.com",
    "User-Agent": "software-portfolio-live-sync",
  };

  let stats: LeetCodeLiveStats | undefined;
  let problemsAdded = 0;

  try {
    const profileQuery = `
      query userProfile($username: String!) {
        matchedUser(username: $username) {
          userCalendar {
            submissionCalendar
          }
          submitStatsGlobal {
            acSubmissionNum {
              difficulty
              count
            }
          }
        }
      }
    `;

    const recentQuery = `
      query recentAc($username: String!, $limit: Int!) {
        recentAcSubmissionList(username: $username, limit: $limit) {
          title
          titleSlug
          timestamp
        }
      }
    `;

    const [profileRes, recentRes] = await Promise.all([
      fetch("https://leetcode.com/graphql", {
        method: "POST",
        headers,
        body: JSON.stringify({ query: profileQuery, variables: { username } }),
        signal: AbortSignal.timeout(5500),
      }),
      fetch("https://leetcode.com/graphql", {
        method: "POST",
        headers,
        body: JSON.stringify({ query: recentQuery, variables: { username, limit: 20 } }),
        signal: AbortSignal.timeout(5500),
      }),
    ]);

    if (profileRes.ok) {
      const profileJson: unknown = await profileRes.json();
      if (
        isRecord(profileJson) &&
        isRecord(profileJson.data) &&
        isRecord(profileJson.data.matchedUser)
      ) {
        const user = profileJson.data.matchedUser;
        if (isRecord(user.submitStatsGlobal) && Array.isArray(user.submitStatsGlobal.acSubmissionNum)) {
          let totalSolved = 0;
          let easy = 0;
          let medium = 0;
          let hard = 0;
          for (const item of user.submitStatsGlobal.acSubmissionNum) {
            if (!isRecord(item)) continue;
            const count = typeof item.count === "number" ? item.count : 0;
            if (item.difficulty === "All") totalSolved = count;
            if (item.difficulty === "Easy") easy = count;
            if (item.difficulty === "Medium") medium = count;
            if (item.difficulty === "Hard") hard = count;
          }
          stats = { username, totalSolved, easy, medium, hard };
        }

        if (isRecord(user.userCalendar) && typeof user.userCalendar.submissionCalendar === "string") {
          try {
            const calParsed: unknown = JSON.parse(user.userCalendar.submissionCalendar);
            if (isRecord(calParsed)) {
              for (const [tsSec, count] of Object.entries(calParsed)) {
                const subCount = Number(count);
                if (!Number.isFinite(subCount) || subCount <= 0) continue;
                const date = formatUtcIso(Number(tsSec) * 1000);
                if (!parseIsoDateParts(date)) continue;
                const day = ensureDay(days, date);
                const levelBoost = subCount >= 5 ? 3 : subCount >= 2 ? 2 : 1;
                day.level = maxActivityLevel(day.level, levelBoost);
              }
            }
          } catch {
            // Ignore malformed calendar string
          }
        }
      }
    }

    if (recentRes.ok) {
      const recentJson: unknown = await recentRes.json();
      if (
        isRecord(recentJson) &&
        isRecord(recentJson.data) &&
        Array.isArray(recentJson.data.recentAcSubmissionList)
      ) {
        const newlyAdded: Array<{ date: string; slug: string }> = [];

        for (const sub of recentJson.data.recentAcSubmissionList) {
          if (!isRecord(sub)) continue;
          const title = typeof sub.title === "string" ? sub.title : "";
          const slug = typeof sub.titleSlug === "string" ? sub.titleSlug : "";
          const ts = typeof sub.timestamp === "string" ? Number(sub.timestamp) : Number(sub.timestamp);
          if (!title || !slug || !Number.isFinite(ts)) continue;

          const date = formatUtcIso(ts * 1000);
          if (!parseIsoDateParts(date)) continue;

          const day = ensureDay(days, date);
          if (!day.leetcode.some((p) => p.slug === slug)) {
            day.leetcode.push({ title, slug });
            newlyAdded.push({ date, slug });
            problemsAdded++;
          }
        }

        // Enrich up to 8 newly fetched problems with difficulty & topic tag
        const toEnrich = newlyAdded.slice(0, 8);
        const metas = await Promise.all(
          toEnrich.map(async (item) => ({
            ...item,
            meta: await fetchLeetCodeQuestionMeta(item.slug),
          }))
        );

        for (const enriched of metas) {
          const day = days[enriched.date];
          if (!day) continue;
          const target = day.leetcode.find((p) => p.slug === enriched.slug);
          if (target) {
            if (enriched.meta.difficulty) target.difficulty = enriched.meta.difficulty;
            if (enriched.meta.topic) target.topic = enriched.meta.topic;
          }
        }
      }
    } else {
      return {
        stats,
        problemsAdded,
        warning: `LeetCode GraphQL returned HTTP ${recentRes.status}.`,
      };
    }

    return { stats, problemsAdded };
  } catch (err) {
    return {
      stats,
      problemsAdded,
      warning: `LeetCode sync failed: ${err instanceof Error ? err.message : "unknown error"}`,
    };
  }
}

export async function syncLiveActivity(options?: {
  resetSeed?: boolean;
  githubUsername?: string;
  leetcodeUsername?: string;
}): Promise<SyncReport> {
  const existing = await readActivityJsonRaw();
  const storedProfile = await readStoredProfileRaw();

  const githubUsername =
    (options?.githubUsername ?? storedProfile.identity.handles.githubUsername).trim();
  const leetcodeUsername =
    (options?.leetcodeUsername ?? storedProfile.identity.handles.leetcodeUsername).trim();

  const todayIso = formatUtcIso(Date.now());
  const rangeEnd = todayIso;
  const rangeStart = addDaysIso(todayIso, -364);

  const shouldReset = Boolean(options?.resetSeed) || Boolean(existing.isSeed);
  const days: Record<string, ActivityDay> = shouldReset ? {} : { ...existing.days };

  const warnings: string[] = [];
  let githubSynced = false;
  let leetcodeSynced = false;
  let githubCommitsAdded = 0;
  let leetcodeProblemsAdded = 0;
  let githubStats = shouldReset ? undefined : existing.githubStats;
  let leetcodeStats = shouldReset ? undefined : existing.leetcodeStats;

  if (githubUsername) {
    const gh = await fetchGitHubLive(githubUsername, days, rangeStart, rangeEnd);
    if (gh.stats) githubStats = gh.stats;
    githubCommitsAdded = gh.commitsAdded;
    if (gh.warning) {
      warnings.push(gh.warning);
    } else {
      githubSynced = true;
    }
  } else {
    warnings.push("GitHub username not configured.");
  }

  if (leetcodeUsername) {
    const lc = await fetchLeetCodeLive(leetcodeUsername, days);
    if (lc.stats) leetcodeStats = lc.stats;
    leetcodeProblemsAdded = lc.problemsAdded;
    if (lc.warning) {
      warnings.push(lc.warning);
    } else {
      leetcodeSynced = true;
    }
  } else {
    warnings.push("LeetCode username not configured.");
  }

  // Recompute levels across all days
  for (const [dateKey, day] of Object.entries(days)) {
    if (!parseIsoDateParts(dateKey)) continue;
    day.level = maxActivityLevel(day.level, computeDayLevel(day));
  }

  let nextDataset: ActivityDataset = {
    generatedAt: new Date().toISOString(),
    rangeStart,
    rangeEnd,
    isSeed: !githubUsername && !leetcodeUsername && shouldReset ? true : false,
    ...(githubStats ? { githubStats } : {}),
    ...(leetcodeStats ? { leetcodeStats } : {}),
    summary: recomputeActivitySummary(days, rangeStart, rangeEnd),
    days,
  };

  nextDataset = await mergeGardenIntoDataset(nextDataset);

  // Persist to persistent runtime data/activity.json
  await fs.mkdir(path.dirname(DATA_ACTIVITY_PATH), { recursive: true });
  await fs.writeFile(DATA_ACTIVITY_PATH, `${JSON.stringify(nextDataset, null, 2)}\n`, "utf-8");

  // Also keep public/data/activity.json updated when running locally if writable
  try {
    await fs.mkdir(path.dirname(PUBLIC_ACTIVITY_PATH), { recursive: true });
    await fs.writeFile(PUBLIC_ACTIVITY_PATH, `${JSON.stringify(nextDataset, null, 2)}\n`, "utf-8");
  } catch {
    // Ignore if public/ is read-only in strict containers
  }

  return {
    dataset: nextDataset,
    githubSynced,
    leetcodeSynced,
    githubCommitsAdded,
    leetcodeProblemsAdded,
    warnings,
  };
}

