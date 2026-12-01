import { Suspense } from "react";
import type { Metadata } from "next";
import { Shield } from "lucide-react";
import { isAdminAuthenticated, isAdminConfigured } from "@/lib/auth";
import { readActivityJsonRaw } from "@/lib/activity";
import { getAllGardenEntries, getAllProjects, getPageMdx } from "@/lib/mdx";
import { readStoredProfileRaw } from "@/lib/profile";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { AdminStudio } from "@/components/admin/AdminStudio";

export const metadata: Metadata = {
  title: "Admin Studio — Harsh Raval",
  description: "Protected publishing studio for Garden blogs, profile highlights, and live telemetry sync.",
  robots: { index: false, follow: false },
};

async function AdminGate() {
  const configured = isAdminConfigured();
  const authenticated = await isAdminAuthenticated();

  if (!configured || !authenticated) {
    return <AdminLoginForm configured={configured} />;
  }

  const [gardenEntries, nowPage, usesPage, projects, profileData, activity] = await Promise.all([
    getAllGardenEntries(),
    getPageMdx("now"),
    getPageMdx("uses"),
    getAllProjects(),
    readStoredProfileRaw(),
    readActivityJsonRaw(),
  ]);

  return (
    <AdminStudio
      initialGarden={gardenEntries}
      initialNow={nowPage}
      initialUses={usesPage}
      initialProjects={projects}
      initialProfile={profileData}
      initialSync={{
        handles: profileData.identity.handles,
        hasGithubToken: Boolean((process.env.GITHUB_TOKEN || process.env.GH_PAT || "").trim()),
        hasWebhookSecret: Boolean((process.env.GITHUB_WEBHOOK_SECRET || "").trim()),
        generatedAt: activity.generatedAt,
        isSeed: Boolean(activity.isSeed),
        summary: activity.summary,
        githubStats: activity.githubStats ?? null,
        leetcodeStats: activity.leetcodeStats ?? null,
      }}
    />
  );
}

export default function AdminPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-mono text-ink-muted">
          <Shield className="w-3.5 h-3.5 text-accent" />
          <span>/admin</span>
          <span className="text-hairline-hover">&bull;</span>
          <span>Live Publishing &amp; Sync Studio</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
          Publishing Studio
        </h1>
        <p className="text-sm text-ink-secondary max-w-2xl leading-relaxed">
          Publish blogs and TILs directly to the Digital Garden, manage your profile &amp;
          LinkedIn highlights, and synchronize live GitHub and LeetCode telemetry.
        </p>
      </div>

      <div className="border-t border-hairline/80" />

      <Suspense
        fallback={
          <div className="rounded-lg border border-hairline bg-surface p-8 text-center font-mono text-xs text-ink-muted">
            Checking session...
          </div>
        }
      >
        <AdminGate />
      </Suspense>
    </div>
  );
}

