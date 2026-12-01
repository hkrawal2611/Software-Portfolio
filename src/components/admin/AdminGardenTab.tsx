"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Plus, Save, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { GardenFrontmatter } from "@/lib/mdx";
import type { GardenKind } from "@/types/activity";

export interface GardenEntryItem {
  frontmatter: GardenFrontmatter;
  content: string;
}

interface AdminGardenTabProps {
  initialEntries: GardenEntryItem[];
}

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function AdminGardenTab({ initialEntries }: AdminGardenTabProps) {
  const [entries, setEntries] = useState<GardenEntryItem[]>(initialEntries);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(
    initialEntries[0]?.frontmatter.slug ?? null
  );

  const first = initialEntries[0];
  const [title, setTitle] = useState(first?.frontmatter.title ?? "");
  const [slug, setSlug] = useState(first?.frontmatter.slug ?? "");
  const [date, setDate] = useState(first?.frontmatter.date ?? getTodayIso());
  const [kind, setKind] = useState<GardenKind>(first?.frontmatter.kind ?? "til");
  const [tagsText, setTagsText] = useState(first?.frontmatter.tags.join(", ") ?? "");
  const [summary, setSummary] = useState(first?.frontmatter.summary ?? "");
  const [content, setContent] = useState(first?.content ?? "");
  const [previewMode, setPreviewMode] = useState(false);

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadEntry = (entry: GardenEntryItem) => {
    setSelectedSlug(entry.frontmatter.slug);
    setTitle(entry.frontmatter.title);
    setSlug(entry.frontmatter.slug);
    setDate(entry.frontmatter.date);
    setKind(entry.frontmatter.kind);
    setTagsText(entry.frontmatter.tags.join(", "));
    setSummary(entry.frontmatter.summary);
    setContent(entry.content);
    setStatusMsg(null);
    setErrorMsg(null);
  };

  const startNewPost = () => {
    setSelectedSlug(null);
    setTitle("");
    setSlug("");
    setDate(getTodayIso());
    setKind("til");
    setTagsText("");
    setSummary("");
    setContent("## Context\n\nWrite your engineering note, TIL, or post-mortem in Markdown/MDX.\n\n```ts\n// Code snippets highlight automatically\n```\n");
    setStatusMsg(null);
    setErrorMsg(null);
  };

  const refreshEntries = async () => {
    const res = await fetch("/api/admin/garden", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { entries: GardenEntryItem[] };
      setEntries(data.entries);
    }
  };

  const handlePublish = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);

    const finalSlug = toSlug(slug || title);
    const tags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    try {
      const res = await fetch("/api/admin/garden", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          slug: finalSlug,
          date,
          kind,
          tags,
          summary,
          content,
        }),
      });

      const data = (await res.json()) as { ok?: boolean; error?: string; frontmatter?: GardenFrontmatter };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to publish post.");
        return;
      }

      if (data.frontmatter) {
        setSelectedSlug(data.frontmatter.slug);
        setSlug(data.frontmatter.slug);
      }
      await refreshEntries();
      setStatusMsg(`Published live to /garden/${finalSlug}`);
    } catch {
      setErrorMsg("Network error while saving post.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedSlug) return;
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);

    try {
      const res = await fetch(`/api/admin/garden?slug=${encodeURIComponent(selectedSlug)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setErrorMsg(data.error ?? "Failed to delete entry.");
        return;
      }

      await refreshEntries();
      startNewPost();
      setStatusMsg("Entry deleted and cache revalidated.");
    } catch {
      setErrorMsg("Network error while deleting entry.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Post List */}
      <div className="lg:col-span-4 space-y-3">
        <button
          type="button"
          onClick={startNewPost}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-accent-border bg-accent-surface hover:border-accent font-mono text-xs text-accent-text transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Blog / TIL / Post-Mortem</span>
        </button>

        <div className="rounded-lg border border-hairline bg-surface divide-y divide-hairline/70 max-h-[540px] overflow-y-auto">
          {entries.length === 0 ? (
            <div className="p-4 text-xs font-mono text-ink-muted">No garden posts yet.</div>
          ) : (
            entries.map((item) => {
              const active = item.frontmatter.slug === selectedSlug;
              return (
                <button
                  key={item.frontmatter.slug}
                  type="button"
                  onClick={() => loadEntry(item)}
                  className={cn(
                    "w-full text-left p-3.5 transition-colors space-y-1",
                    active ? "bg-surface-elevated" : "hover:bg-surface-elevated/50"
                  )}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="text-accent-text uppercase">{item.frontmatter.kind}</span>
                    <span className="text-ink-muted tabular-nums">{item.frontmatter.date}</span>
                  </div>
                  <div className="text-xs font-medium text-ink line-clamp-2">
                    {item.frontmatter.title}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right Column: Editor */}
      <form
        onSubmit={(e) => void handlePublish(e)}
        className="lg:col-span-8 rounded-lg border border-hairline bg-surface p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline/80 pb-3">
          <span className="text-xs font-mono text-ink-muted">
            {selectedSlug ? `Editing /garden/${selectedSlug}` : "Creating new /garden post"}
          </span>

          <div className="flex items-center gap-2">
            {selectedSlug && (
              <Link
                href={`/garden/${selectedSlug}`}
                target="_blank"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-hairline text-xs font-mono text-ink-secondary hover:text-ink"
              >
                <span>View Live</span>
                <ArrowUpRight className="w-3 h-3" />
              </Link>
            )}
            <button
              type="button"
              onClick={() => setPreviewMode((p) => !p)}
              className="px-2.5 py-1 rounded border border-hairline text-xs font-mono text-ink-secondary hover:text-ink"
            >
              {previewMode ? "Edit MDX" : "Quick Preview"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1 sm:col-span-2">
            <label className="block text-[11px] font-mono text-ink-muted">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                const next = e.target.value;
                setTitle(next);
                if (!selectedSlug) setSlug(toSlug(next));
              }}
              required
              placeholder="PostgreSQL Partial Indexes in Production"
              className="w-full px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-mono text-ink-muted">Slug</label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(toSlug(e.target.value))}
              required
              placeholder="postgres-partial-indexes"
              className="w-full px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="block text-[11px] font-mono text-ink-muted">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-2.5 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-mono text-ink-muted">Kind</label>
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as GardenKind)}
                className="w-full px-2.5 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
              >
                <option value="til">TIL</option>
                <option value="postmortem">Post-Mortem</option>
                <option value="note">Deep Note</option>
              </select>
            </div>
          </div>

          <div className="space-y-1 sm:col-span-2">
            <label className="block text-[11px] font-mono text-ink-muted">
              Tags (comma-separated)
            </label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="postgresql, docker, systems"
              className="w-full px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
            />
          </div>

          <div className="space-y-1 sm:col-span-2">
            <label className="block text-[11px] font-mono text-ink-muted">Summary</label>
            <input
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="One-line summary shown in the /garden index..."
              className="w-full px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="block text-[11px] font-mono text-ink-muted">
            MDX Body (supports headings, GFM tables, code blocks &amp; &lt;Adr /&gt;)
          </label>
          {previewMode ? (
            <div className="min-h-[280px] max-h-[420px] overflow-y-auto p-4 rounded border border-hairline bg-canvas space-y-2 text-xs text-ink-secondary whitespace-pre-wrap font-mono leading-relaxed">
              {content}
            </div>
          ) : (
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={13}
              required
              spellCheck={false}
              className="w-full p-3.5 rounded border border-hairline bg-canvas font-mono text-xs text-ink leading-relaxed focus:outline-none focus:border-hairline-hover resize-y"
            />
          )}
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

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-hairline/80">
          {selectedSlug ? (
            <button
              type="button"
              onClick={() => void handleDelete()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#EF4444]/50 text-xs font-mono text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Post</span>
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
            <span>{saving ? "Publishing..." : selectedSlug ? "Save & Revalidate" : "Publish Live"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

