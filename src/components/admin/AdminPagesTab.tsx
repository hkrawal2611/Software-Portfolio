"use client";

import { useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PageFrontmatter, ProjectFrontmatter } from "@/lib/mdx";

export interface PageItem {
  frontmatter: PageFrontmatter;
  content: string;
}

export interface ProjectItem {
  frontmatter: ProjectFrontmatter;
  content: string;
}

interface AdminPagesTabProps {
  initialNow: PageItem | null;
  initialUses: PageItem | null;
  initialProjects: ProjectItem[];
}

type TargetSelection =
  | { type: "page"; slug: "now" | "uses" }
  | { type: "project"; slug: string | null };

function toSlug(val: string): string {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function AdminPagesTab({
  initialNow,
  initialUses,
  initialProjects,
}: AdminPagesTabProps) {
  const [nowPage, setNowPage] = useState<PageItem | null>(initialNow);
  const [usesPage, setUsesPage] = useState<PageItem | null>(initialUses);
  const [projects, setProjects] = useState<ProjectItem[]>(initialProjects);
  const [selection, setSelection] = useState<TargetSelection>({ type: "page", slug: "now" });

  // Form state
  const [title, setTitle] = useState(initialNow?.frontmatter.title ?? "Now");
  const [slug, setSlug] = useState("now");
  const [dateOrUpdated, setDateOrUpdated] = useState(
    initialNow?.frontmatter.lastUpdated ?? "2026-11"
  );
  const [status, setStatus] = useState("Production");
  const [summary, setSummary] = useState(initialNow?.frontmatter.summary ?? "");
  const [recruiterImpact, setRecruiterImpact] = useState("");
  const [architectureNote, setArchitectureNote] = useState("");
  const [metricsText, setMetricsText] = useState("");
  const [stackText, setStackText] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [liveUrl, setLiveUrl] = useState("");
  const [content, setContent] = useState(initialNow?.content ?? "");

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectPage = (targetSlug: "now" | "uses") => {
    const item = targetSlug === "now" ? nowPage : usesPage;
    setSelection({ type: "page", slug: targetSlug });
    setTitle(item?.frontmatter.title ?? (targetSlug === "now" ? "Now" : "Uses"));
    setSlug(targetSlug);
    setDateOrUpdated(item?.frontmatter.lastUpdated ?? "2026-11");
    setSummary(item?.frontmatter.summary ?? "");
    setContent(item?.content ?? "");
    setStatusMsg(null);
    setErrorMsg(null);
  };

  const selectProject = (proj: ProjectItem) => {
    setSelection({ type: "project", slug: proj.frontmatter.slug });
    setTitle(proj.frontmatter.title);
    setSlug(proj.frontmatter.slug);
    setDateOrUpdated(proj.frontmatter.date);
    setStatus(proj.frontmatter.status);
    setSummary(proj.frontmatter.summary);
    setRecruiterImpact(proj.frontmatter.recruiterImpact);
    setArchitectureNote(proj.frontmatter.architectureNote);
    setMetricsText(proj.frontmatter.metrics.join(", "));
    setStackText(proj.frontmatter.stack.join(", "));
    setRepoUrl(proj.frontmatter.repoUrl ?? "");
    setLiveUrl(proj.frontmatter.liveUrl ?? "");
    setContent(proj.content);
    setStatusMsg(null);
    setErrorMsg(null);
  };

  const startNewProject = () => {
    setSelection({ type: "project", slug: null });
    setTitle("");
    setSlug("");
    setDateOrUpdated("2026-11");
    setStatus("Production");
    setSummary("");
    setRecruiterImpact("");
    setArchitectureNote("");
    setMetricsText("");
    setStackText("");
    setRepoUrl("");
    setLiveUrl("");
    setContent("## Problem Statement\n\n## System Architecture\n\n");
    setStatusMsg(null);
    setErrorMsg(null);
  };

  const refreshAll = async () => {
    const res = await fetch("/api/admin/pages", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as {
        pages: { now: PageItem | null; uses: PageItem | null };
        projects: ProjectItem[];
      };
      setNowPage(data.pages.now);
      setUsesPage(data.pages.uses);
      setProjects(data.projects);
    }
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);

    try {
      const payload =
        selection.type === "page"
          ? {
              targetType: "page",
              slug: selection.slug,
              title,
              lastUpdated: dateOrUpdated,
              summary,
              content,
            }
          : {
              targetType: "project",
              title,
              slug: toSlug(slug || title),
              date: dateOrUpdated,
              status,
              summary,
              recruiterImpact,
              architectureNote,
              metrics: metricsText.split(",").map((s) => s.trim()).filter(Boolean),
              stack: stackText.split(",").map((s) => s.trim()).filter(Boolean),
              repoUrl,
              liveUrl,
              content,
            };

      const res = await fetch("/api/admin/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { error?: string; frontmatter?: ProjectFrontmatter };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to save.");
        return;
      }

      await refreshAll();
      if (selection.type === "project" && data.frontmatter) {
        setSelection({ type: "project", slug: data.frontmatter.slug });
        setSlug(data.frontmatter.slug);
        setStatusMsg(`Saved /projects/${data.frontmatter.slug}`);
      } else {
        setStatusMsg(`Saved /${selection.slug}`);
      }
    } catch {
      setErrorMsg("Network error while saving.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProject = async () => {
    if (selection.type !== "project" || !selection.slug) return;
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);

    try {
      const res = await fetch(
        `/api/admin/pages?slug=${encodeURIComponent(selection.slug)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        setErrorMsg("Could not delete project.");
        return;
      }
      await refreshAll();
      selectPage("now");
      setStatusMsg("Project removed and Home revalidated.");
    } catch {
      setErrorMsg("Network error while deleting project.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left List */}
      <div className="lg:col-span-4 space-y-4">
        <div className="rounded-lg border border-hairline bg-surface divide-y divide-hairline/70">
          <div className="px-3.5 py-2 text-[11px] font-mono uppercase tracking-wider text-ink-muted">
            Static Pages
          </div>
          {(["now", "uses"] as const).map((pSlug) => (
            <button
              key={pSlug}
              type="button"
              onClick={() => selectPage(pSlug)}
              className={cn(
                "w-full text-left px-3.5 py-2.5 text-xs font-mono transition-colors flex items-center justify-between",
                selection.type === "page" && selection.slug === pSlug
                  ? "bg-surface-elevated text-ink"
                  : "text-ink-secondary hover:bg-surface-elevated/50"
              )}
            >
              <span>/{pSlug}</span>
              <span className="text-ink-muted">MDX</span>
            </button>
          ))}
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={startNewProject}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-accent-border bg-accent-surface hover:border-accent font-mono text-xs text-accent-text transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Case Study Project</span>
          </button>

          <div className="rounded-lg border border-hairline bg-surface divide-y divide-hairline/70">
            <div className="px-3.5 py-2 text-[11px] font-mono uppercase tracking-wider text-ink-muted">
              Projects ({projects.length})
            </div>
            {projects.map((proj) => (
              <button
                key={proj.frontmatter.slug}
                type="button"
                onClick={() => selectProject(proj)}
                className={cn(
                  "w-full text-left px-3.5 py-2.5 space-y-0.5 transition-colors",
                  selection.type === "project" && selection.slug === proj.frontmatter.slug
                    ? "bg-surface-elevated"
                    : "hover:bg-surface-elevated/50"
                )}
              >
                <div className="text-xs font-medium text-ink truncate">
                  {proj.frontmatter.title}
                </div>
                <div className="text-[11px] font-mono text-ink-muted">
                  /{proj.frontmatter.slug}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right Form */}
      <form
        onSubmit={(e) => void handleSave(e)}
        className="lg:col-span-8 rounded-lg border border-hairline bg-surface p-5 space-y-4"
      >
        <div className="border-b border-hairline/80 pb-3 text-xs font-mono text-ink-muted">
          {selection.type === "page"
            ? `Editing Page /${selection.slug}`
            : selection.slug
              ? `Editing Project /projects/${selection.slug}`
              : "Creating New Project"}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="block text-[11px] font-mono text-ink-muted">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (selection.type === "project" && !selection.slug) {
                  setSlug(toSlug(e.target.value));
                }
              }}
              required
              className="w-full px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-mono text-ink-muted">
              {selection.type === "page" ? "Last Updated" : "Date (YYYY-MM)"}
            </label>
            <input
              type="text"
              value={dateOrUpdated}
              onChange={(e) => setDateOrUpdated(e.target.value)}
              className="w-full px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
            />
          </div>

          {selection.type === "project" && (
            <>
              <div className="space-y-1">
                <label className="block text-[11px] font-mono text-ink-muted">Slug</label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(toSlug(e.target.value))}
                  required
                  className="w-full px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-mono text-ink-muted">Status</label>
                <input
                  type="text"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
                />
              </div>
            </>
          )}

          <div className="space-y-1 sm:col-span-2">
            <label className="block text-[11px] font-mono text-ink-muted">Summary</label>
            <input
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
            />
          </div>

          {selection.type === "project" && (
            <>
              <div className="space-y-1 sm:col-span-2">
                <label className="block text-[11px] font-mono text-ink-muted">
                  Recruiter Impact Summary
                </label>
                <input
                  type="text"
                  value={recruiterImpact}
                  onChange={(e) => setRecruiterImpact(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="block text-[11px] font-mono text-ink-muted">
                  Engineering Architecture Note
                </label>
                <input
                  type="text"
                  value={architectureNote}
                  onChange={(e) => setArchitectureNote(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-mono text-ink-muted">
                  Metrics (comma-separated)
                </label>
                <input
                  type="text"
                  value={metricsText}
                  onChange={(e) => setMetricsText(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-mono text-ink-muted">
                  Stack (comma-separated)
                </label>
                <input
                  type="text"
                  value={stackText}
                  onChange={(e) => setStackText(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-mono text-ink-muted">Repo URL</label>
                <input
                  type="url"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-mono text-ink-muted">Live URL</label>
                <input
                  type="url"
                  value={liveUrl}
                  onChange={(e) => setLiveUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
                />
              </div>
            </>
          )}
        </div>

        <div className="space-y-1">
          <label className="block text-[11px] font-mono text-ink-muted">MDX Body</label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={12}
            required
            spellCheck={false}
            className="w-full p-3.5 rounded border border-hairline bg-canvas font-mono text-xs text-ink leading-relaxed focus:outline-none focus:border-hairline-hover resize-y"
          />
        </div>

        {statusMsg && (
          <div className="p-2.5 rounded border border-accent-border bg-accent-surface text-xs font-mono text-accent-text">
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="p-2.5 rounded border border-[#EF4444]/50 bg-red-50 dark:bg-red-950/20 text-xs font-mono text-red-600 dark:text-red-400">
            {errorMsg}
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-hairline/80">
          {selection.type === "project" && selection.slug ? (
            <button
              type="button"
              onClick={() => void handleDeleteProject()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#EF4444]/50 text-xs font-mono text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Project</span>
            </button>
          ) : (
            <div />
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded border border-accent-border bg-accent-surface hover:border-accent font-mono text-xs text-accent-text transition-colors disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? "Saving..." : "Save & Revalidate"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

