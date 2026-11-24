import fs from "node:fs/promises";
import path from "node:path";

const ACTIVITY_PATH = path.join(process.cwd(), "public", "data", "activity.json");
const GARDEN_DIR = path.join(process.cwd(), "content", "garden");

function parseIsoParts(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function formatUtcIso(epochMs) {
  const dt = new Date(epochMs);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDaysIso(iso, deltaDays) {
  const parts = parseIsoParts(iso);
  if (!parts) return iso;
  return formatUtcIso(Date.UTC(parts[0], parts[1] - 1, parts[2] + deltaDays));
}

function enumerateDateRange(startIso, endIso) {
  const startParts = parseIsoParts(startIso);
  const endParts = parseIsoParts(endIso);
  if (!startParts || !endParts) return [];
  const startMs = Date.UTC(startParts[0], startParts[1] - 1, startParts[2]);
  const endMs = Date.UTC(endParts[0], endParts[1] - 1, endParts[2]);
  if (endMs < startMs) return [];

  const totalDays = Math.min(400, Math.round((endMs - startMs) / 86_400_000) + 1);
  const dates = [];
  for (let i = 0; i < totalDays; i++) {
    dates.push(addDaysIso(startIso, i));
  }
  return dates;
}

function computeLevel(day) {
  const commitCount = (day.commits ?? []).reduce((acc, c) => acc + (c.count ?? 0), 0);
  const lcCount = (day.leetcode ?? []).length;
  const tilCount = (day.til ?? []).length;
  const notesCount = (day.linkedNotes ?? []).length;
  const score = commitCount + lcCount * 3 + tilCount * 2 + notesCount * 3;

  if (score <= 0) return 0;
  if (score <= 2) return 1;
  if (score <= 5) return 2;
  if (score <= 9) return 3;
  return 4;
}

function ensureDay(days, date) {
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
  if (!Array.isArray(days[date].commits)) days[date].commits = [];
  if (!Array.isArray(days[date].leetcode)) days[date].leetcode = [];
  if (!Array.isArray(days[date].til)) days[date].til = [];
  if (!Array.isArray(days[date].linkedNotes)) days[date].linkedNotes = [];
  return days[date];
}

function parseSimpleFrontmatter(raw, fallbackSlug) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw);
  if (!match) return null;

  const meta = {
    slug: fallbackSlug,
    title: fallbackSlug,
    date: "",
    kind: "note",
  };

  for (const line of match[1].split(/\r?\n/)) {
    const kv = /^([a-zA-Z0-9_]+)\s*:\s*(.+)$/.exec(line.trim());
    if (!kv) continue;
    const key = kv[1];
    const value = kv[2].trim().replace(/^["']|["']$/g, "");
    if (key === "slug" || key === "title" || key === "date" || key === "kind") {
      meta[key] = value;
    }
  }

  return meta;
}

async function readExistingDataset() {
  try {
    const raw = await fs.readFile(ACTIVITY_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && parsed.days && typeof parsed.days === "object") {
      return parsed;
    }
  } catch (err) {
    console.warn(`[sync] Could not read existing activity.json (${err.message}); initializing fresh dataset.`);
  }

  const todayIso = formatUtcIso(Date.now());
  return {
    generatedAt: new Date().toISOString(),
    rangeStart: addDaysIso(todayIso, -364),
    rangeEnd: todayIso,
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
}

async function syncGitHub(days, rangeStart, rangeEnd) {
  const token = process.env.GITHUB_TOKEN || process.env.GH_PAT;
  const username = process.env.GITHUB_USERNAME;

  if (!token || !username) {
    console.log("[sync] GitHub: Skipping (GITHUB_TOKEN or GITHUB_USERNAME not set).");
    return null;
  }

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
          commitContributionsByRepository(maxRepositories: 25) {
            repository {
              name
            }
            contributions(first: 20) {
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

  try {
    const todayIso = formatUtcIso(Date.now());
    const fromIso = `${rangeStart}T00:00:00Z`;
    const toDate = todayIso > rangeEnd ? todayIso : rangeEnd;
    const toIso = `${toDate}T23:59:59Z`;

    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "User-Agent": "software-portfolio-sync",
      },
      body: JSON.stringify({
        query,
        variables: { username, from: fromIso, to: toIso },
      }),
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText}`);
    }

    const json = await res.json();
    if (json.errors) {
      throw new Error(json.errors.map((e) => e.message).join("; "));
    }

    const collection = json?.data?.user?.contributionsCollection;
    if (!collection) {
      throw new Error("Missing contributionsCollection in response.");
    }

    // Aggregate per-date, per-repo commits
    const repoCommitsByDate = new Map();
    for (const repoEntry of collection.commitContributionsByRepository ?? []) {
      const repoName = repoEntry?.repository?.name;
      if (!repoName) continue;

      for (const node of repoEntry?.contributions?.nodes ?? []) {
        const date = typeof node?.occurredAt === "string" ? node.occurredAt.slice(0, 10) : "";
        const count = Number(node?.commitCount ?? 0);
        if (!parseIsoParts(date) || count <= 0) continue;

        if (!repoCommitsByDate.has(date)) repoCommitsByDate.set(date, new Map());
        const map = repoCommitsByDate.get(date);
        map.set(repoName, (map.get(repoName) ?? 0) + count);
      }
    }

    let latestDate = null;
    for (const [date, repoMap] of repoCommitsByDate.entries()) {
      const day = ensureDay(days, date);
      for (const [repo, count] of repoMap.entries()) {
        const existingIdx = day.commits.findIndex((c) => c.repo === repo);
        if (existingIdx >= 0) {
          day.commits[existingIdx].count = Math.max(day.commits[existingIdx].count, count);
        } else {
          day.commits.push({ repo, count });
        }
      }
      if (!latestDate || date > latestDate) latestDate = date;
    }

    // Backfill calendar days where count > 0 but repo breakdown wasn't included
    for (const week of collection.contributionCalendar?.weeks ?? []) {
      for (const cDay of week?.contributionDays ?? []) {
        const date = cDay?.date;
        const count = Number(cDay?.contributionCount ?? 0);
        if (!parseIsoParts(date) || count <= 0) continue;
        const day = ensureDay(days, date);
        if (day.commits.length === 0) {
          day.commits.push({ repo: "github-contributions", count });
        }
        if (!latestDate || date > latestDate) latestDate = date;
      }
    }

    console.log(`[sync] GitHub: Merged commits for ${username} (${repoCommitsByDate.size} repo-days).`);
    return latestDate;
  } catch (err) {
    console.warn(`[sync] GitHub fetch failed safely: ${err.message}`);
    return null;
  }
}

async function syncLeetCode(days) {
  const username = process.env.LEETCODE_USERNAME;
  if (!username) {
    console.log("[sync] LeetCode: Skipping (LEETCODE_USERNAME not set).");
    return null;
  }

  const calendarQuery = `
    query userCalendar($username: String!) {
      matchedUser(username: $username) {
        userCalendar {
          submissionCalendar
        }
      }
    }
  `;

  const recentQuery = `
    query recentAcSubmissions($username: String!, $limit: Int!) {
      recentAcSubmissionList(username: $username, limit: $limit) {
        title
        titleSlug
        timestamp
      }
    }
  `;

  let latestDate = null;

  try {
    const [calRes, recentRes] = await Promise.all([
      fetch("https://leetcode.com/graphql", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Referer: "https://leetcode.com",
          "User-Agent": "software-portfolio-sync",
        },
        body: JSON.stringify({ query: calendarQuery, variables: { username } }),
      }),
      fetch("https://leetcode.com/graphql", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Referer: "https://leetcode.com",
          "User-Agent": "software-portfolio-sync",
        },
        body: JSON.stringify({ query: recentQuery, variables: { username, limit: 20 } }),
      }),
    ]);

    let mergedProblems = 0;

    if (recentRes.ok) {
      const recentJson = await recentRes.json();
      const list = recentJson?.data?.recentAcSubmissionList ?? [];
      for (const sub of list) {
        if (!sub?.title || !sub?.titleSlug || !sub?.timestamp) continue;
        const date = formatUtcIso(Number(sub.timestamp) * 1000);
        if (!parseIsoParts(date)) continue;

        const day = ensureDay(days, date);
        if (!day.leetcode.some((p) => p.slug === sub.titleSlug)) {
          day.leetcode.push({ title: sub.title, slug: sub.titleSlug });
          mergedProblems++;
        }
        if (!latestDate || date > latestDate) latestDate = date;
      }
    } else {
      console.warn(`[sync] LeetCode recent submissions HTTP ${recentRes.status}`);
    }

    if (calRes.ok) {
      const calJson = await calRes.json();
      const rawCal = calJson?.data?.matchedUser?.userCalendar?.submissionCalendar;
      if (typeof rawCal === "string" && rawCal.trim().length > 0) {
        const parsedCal = JSON.parse(rawCal);
        for (const [tsSec, count] of Object.entries(parsedCal)) {
          if (Number(count) <= 0) continue;
          const date = formatUtcIso(Number(tsSec) * 1000);
          if (!parseIsoParts(date)) continue;
          const day = ensureDay(days, date);
          if (day.level === 0) {
            day.level = 1;
          }
          if (!latestDate || date > latestDate) latestDate = date;
        }
      }
    } else {
      console.warn(`[sync] LeetCode calendar HTTP ${calRes.status}`);
    }

    console.log(`[sync] LeetCode: Merged ${mergedProblems} accepted problems for ${username}.`);
    return latestDate;
  } catch (err) {
    console.warn(`[sync] LeetCode fetch failed safely: ${err.message}`);
    return null;
  }
}

async function syncGardenNotes(days) {
  let attachedCount = 0;
  try {
    const files = await fs.readdir(GARDEN_DIR);
    for (const file of files) {
      if (!file.endsWith(".mdx")) continue;
      const raw = await fs.readFile(path.join(GARDEN_DIR, file), "utf-8");
      const meta = parseSimpleFrontmatter(raw, file.replace(/\.mdx$/, ""));
      if (!meta || !parseIsoParts(meta.date)) continue;

      const kind =
        meta.kind === "til" || meta.kind === "postmortem" || meta.kind === "note"
          ? meta.kind
          : "note";

      const day = ensureDay(days, meta.date);
      if (!day.linkedNotes.some((n) => n.slug === meta.slug)) {
        day.linkedNotes.push({
          slug: meta.slug,
          title: meta.title,
          kind,
        });
        attachedCount++;
      }
    }
    console.log(`[sync] Garden: Verified linked notes (${attachedCount} newly attached).`);
  } catch (err) {
    console.warn(`[sync] Garden scan skipped: ${err.message}`);
  }
}

function recomputeAll(dataset) {
  const orderedDates = enumerateDateRange(dataset.rangeStart, dataset.rangeEnd);

  let activeDays = 0;
  let totalCommits = 0;
  let totalProblems = 0;
  let totalTils = 0;
  let longestStreak = 0;
  let runningStreak = 0;

  for (const date of orderedDates) {
    const day = dataset.days[date];
    if (!day) {
      runningStreak = 0;
      continue;
    }

    const computed = computeLevel(day);
    day.level = Math.max(day.level ?? 0, computed);

    const commitsToday = (day.commits ?? []).reduce((acc, c) => acc + (c.count ?? 0), 0);
    const problemsToday = (day.leetcode ?? []).length;
    const tilsToday = (day.til ?? []).length + (day.linkedNotes ?? []).length;
    const isActive = commitsToday > 0 || problemsToday > 0 || tilsToday > 0 || day.level > 0;

    totalCommits += commitsToday;
    totalProblems += problemsToday;
    totalTils += tilsToday;

    if (isActive) {
      activeDays++;
      runningStreak++;
      if (runningStreak > longestStreak) longestStreak = runningStreak;
    } else {
      runningStreak = 0;
    }
  }

  let currentStreak = 0;
  for (let i = orderedDates.length - 1; i >= 0; i--) {
    const day = dataset.days[orderedDates[i]];
    if (day && day.level > 0) {
      currentStreak++;
    } else {
      break;
    }
  }

  dataset.summary = {
    activeDays,
    currentStreak,
    longestStreak,
    totalCommits,
    totalProblems,
    totalTils,
  };
}

async function main() {
  const dataset = await readExistingDataset();
  const initialSummary = JSON.stringify(dataset.summary);
  const initialDaysCount = Object.keys(dataset.days).length;

  const ghLatest = await syncGitHub(dataset.days, dataset.rangeStart, dataset.rangeEnd);
  const lcLatest = await syncLeetCode(dataset.days);
  await syncGardenNotes(dataset.days);

  // Only advance window end if external live sources returned newer activity dates
  const liveDates = [ghLatest, lcLatest].filter(Boolean);
  for (const d of liveDates) {
    if (d > dataset.rangeEnd) {
      dataset.rangeEnd = d;
      dataset.rangeStart = addDaysIso(d, -364);
    }
  }

  recomputeAll(dataset);

  const summaryChanged = JSON.stringify(dataset.summary) !== initialSummary;
  const daysChanged = Object.keys(dataset.days).length !== initialDaysCount;

  if (summaryChanged || daysChanged || liveDates.length > 0) {
    dataset.generatedAt = new Date().toISOString();
  }

  await fs.mkdir(path.dirname(ACTIVITY_PATH), { recursive: true });
  await fs.writeFile(ACTIVITY_PATH, `${JSON.stringify(dataset, null, 2)}\n`, "utf-8");
  console.log("[sync] Wrote", ACTIVITY_PATH, "Summary:", dataset.summary);
}

main().catch((err) => {
  console.error("[sync] Fatal error:", err);
  process.exitCode = 1;
});

