import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { readActivityJsonRaw } from "@/lib/activity";
import { syncLiveActivity } from "@/lib/live-sync";
import { readStoredProfileRaw } from "@/lib/profile";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [dataset, profile] = await Promise.all([
    readActivityJsonRaw(),
    readStoredProfileRaw(),
  ]);

  return NextResponse.json({
    handles: profile.identity.handles,
    hasGithubToken: Boolean((process.env.GITHUB_TOKEN || process.env.GH_PAT || "").trim()),
    hasWebhookSecret: Boolean((process.env.GITHUB_WEBHOOK_SECRET || "").trim()),
    generatedAt: dataset.generatedAt,
    isSeed: Boolean(dataset.isSeed),
    summary: dataset.summary,
    githubStats: dataset.githubStats ?? null,
    leetcodeStats: dataset.leetcodeStats ?? null,
  });
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let resetSeed = false;
  let githubUsername: string | undefined;
  let leetcodeUsername: string | undefined;

  try {
    const body: unknown = await request.json();
    if (typeof body === "object" && body !== null) {
      const record = body as Record<string, unknown>;
      resetSeed = Boolean(record.resetSeed);
      if (typeof record.githubUsername === "string") {
        githubUsername = record.githubUsername;
      }
      if (typeof record.leetcodeUsername === "string") {
        leetcodeUsername = record.leetcodeUsername;
      }
    }
  } catch {
    // Allow empty POST body
  }

  const report = await syncLiveActivity({
    resetSeed,
    githubUsername,
    leetcodeUsername,
  });

  revalidateTag("activity", { expire: 0 });
  revalidatePath("/activity");

  return NextResponse.json({
    ok: true,
    githubSynced: report.githubSynced,
    leetcodeSynced: report.leetcodeSynced,
    githubCommitsAdded: report.githubCommitsAdded,
    leetcodeProblemsAdded: report.leetcodeProblemsAdded,
    warnings: report.warnings,
    summary: report.dataset.summary,
    generatedAt: report.dataset.generatedAt,
    isSeed: Boolean(report.dataset.isSeed),
    githubStats: report.dataset.githubStats ?? null,
    leetcodeStats: report.dataset.leetcodeStats ?? null,
  });
}

