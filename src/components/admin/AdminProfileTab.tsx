"use client";

import { useState, type ChangeEvent } from "react";
import { ArrowDown, ArrowUp, Plus, Save, Trash2, Upload } from "lucide-react";
import type { ExperienceEntry, LinkedInHighlight, ProfileData } from "@/data/profile";

interface AdminProfileTabProps {
  initialProfile: ProfileData;
  onProfileSaved?: (next: ProfileData) => void;
}

export function AdminProfileTab({
  initialProfile,
  onProfileSaved,
}: AdminProfileTabProps) {
  const [form, setForm] = useState<ProfileData>(initialProfile);
  const [saving, setSaving] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleResumeUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadingResume(true);
    setStatusMsg(null);
    setErrorMsg(null);

    try {
      const body = new FormData();
      body.append("file", file);

      const res = await fetch("/api/admin/resume", {
        method: "POST",
        body,
      });

      const data = (await res.json()) as {
        ok?: boolean;
        resumeUrl?: string;
        bytes?: number;
        error?: string;
      };

      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to upload resume PDF.");
        return;
      }

      const nextResumeUrl = data.resumeUrl ?? "/api/resume";
      const nextProfile: ProfileData = {
        ...form,
        identity: {
          ...form.identity,
          links: {
            ...form.identity.links,
            resume: nextResumeUrl,
          },
        },
      };
      setForm(nextProfile);
      onProfileSaved?.(nextProfile);

      const kb = data.bytes ? Math.max(1, Math.round(data.bytes / 1024)) : null;
      setStatusMsg(
        kb
          ? `Uploaded resume PDF (${kb} KB) and set Resume URL to ${nextResumeUrl}.`
          : `Uploaded resume PDF and set Resume URL to ${nextResumeUrl}.`,
      );
    } catch {
      setErrorMsg("Network error while uploading resume PDF.");
    } finally {
      setUploadingResume(false);
    }
  };

  const updateIdentity = (patch: Partial<ProfileData["identity"]>) => {
    setForm((prev) => ({
      ...prev,
      identity: { ...prev.identity, ...patch },
    }));
  };

  const addLinkedInHighlight = () => {
    const newHighlight: LinkedInHighlight = {
      id: `li-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      title: "",
      summary: "",
      url: form.identity.links.linkedin,
    };
    setForm((prev) => ({
      ...prev,
      linkedinHighlights: [newHighlight, ...prev.linkedinHighlights],
    }));
  };

  const updateHighlight = (index: number, patch: Partial<LinkedInHighlight>) => {
    setForm((prev) => {
      const next = [...prev.linkedinHighlights];
      next[index] = { ...next[index], ...patch };
      return { ...prev, linkedinHighlights: next };
    });
  };

  const removeHighlight = (index: number) => {
    setForm((prev) => ({
      ...prev,
      linkedinHighlights: prev.linkedinHighlights.filter((_, i) => i !== index),
    }));
  };

  const addExperience = () => {
    const blankRole: ExperienceEntry = {
      title: "",
      organization: "",
      period: "",
      engineerBullets: [],
      recruiterBullets: [],
    };
    setForm((prev) => ({
      ...prev,
      experience: [blankRole, ...prev.experience],
    }));
  };

  const updateExperience = (index: number, patch: Partial<ExperienceEntry>) => {
    setForm((prev) => {
      const next = [...prev.experience];
      next[index] = { ...next[index], ...patch };
      return { ...prev, experience: next };
    });
  };

  const moveExperience = (index: number, delta: -1 | 1) => {
    setForm((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.experience.length) return prev;
      const next = [...prev.experience];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return { ...prev, experience: next };
    });
  };

  const removeExperience = (index: number) => {
    setForm((prev) => ({
      ...prev,
      experience: prev.experience.filter((_, i) => i !== index),
    }));
  };

  const clearAllExperience = () => {
    setForm((prev) => ({
      ...prev,
      experience: [],
    }));
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);

    try {
      const cleanedProfile: ProfileData = {
        ...form,
        experience: form.experience
          .map((item) => ({
            title: item.title.trim(),
            organization: item.organization.trim(),
            period: item.period.trim(),
            engineerBullets: item.engineerBullets.map((b) => b.trim()).filter(Boolean),
            recruiterBullets: item.recruiterBullets.map((b) => b.trim()).filter(Boolean),
          }))
          .filter((item) => item.title.length > 0 || item.organization.length > 0),
      };

      const res = await fetch("/api/admin/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: cleanedProfile }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        profile?: ProfileData;
      };

      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to update profile.");
        return;
      }

      if (data.profile) {
        setForm(data.profile);
        onProfileSaved?.(data.profile);
      }
      setStatusMsg("Profile, experience, handles, and LinkedIn highlights saved live.");
    } catch {
      setErrorMsg("Network error while saving profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSave(e)} className="space-y-6">
      {/* Real Handles */}
      <div className="rounded-lg border border-hairline bg-surface p-5 space-y-4">
        <div className="border-b border-hairline/80 pb-2 text-xs font-mono text-ink-muted">
          LIVE TELEMETRY HANDLES
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="block text-[11px] font-mono text-ink-muted">
              GitHub Username
            </label>
            <input
              type="text"
              value={form.identity.handles.githubUsername}
              onChange={(e) =>
                updateIdentity({
                  handles: { ...form.identity.handles, githubUsername: e.target.value.trim() },
                })
              }
              placeholder="e.g. harshraval"
              className="w-full px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-mono text-ink-muted">
              LeetCode Username
            </label>
            <input
              type="text"
              value={form.identity.handles.leetcodeUsername}
              onChange={(e) =>
                updateIdentity({
                  handles: { ...form.identity.handles, leetcodeUsername: e.target.value.trim() },
                })
              }
              placeholder="e.g. harsh_lc"
              className="w-full px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
            />
          </div>
        </div>
      </div>

      {/* Identity & Social Links */}
      <div className="rounded-lg border border-hairline bg-surface p-5 space-y-4">
        <div className="border-b border-hairline/80 pb-2 text-xs font-mono text-ink-muted">
          IDENTITY &amp; CONTACT LINKS
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="block text-[11px] font-mono text-ink-muted">Display Name</label>
            <input
              type="text"
              value={form.identity.name}
              onChange={(e) => updateIdentity({ name: e.target.value })}
              className="w-full px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-mono text-ink-muted">Role</label>
            <input
              type="text"
              value={form.identity.role}
              onChange={(e) => updateIdentity({ role: e.target.value })}
              className="w-full px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-mono text-ink-muted">Availability</label>
            <input
              type="text"
              value={form.identity.availability}
              onChange={(e) => updateIdentity({ availability: e.target.value })}
              className="w-full px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-mono text-ink-muted">Location</label>
            <input
              type="text"
              value={form.identity.location}
              onChange={(e) => updateIdentity({ location: e.target.value })}
              className="w-full px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-mono text-ink-muted">GitHub URL</label>
            <input
              type="url"
              value={form.identity.links.github}
              onChange={(e) =>
                updateIdentity({
                  links: { ...form.identity.links, github: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-mono text-ink-muted">LinkedIn URL</label>
            <input
              type="url"
              value={form.identity.links.linkedin}
              onChange={(e) =>
                updateIdentity({
                  links: { ...form.identity.links, linkedin: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-mono text-ink-muted">Email (mailto:...)</label>
            <input
              type="text"
              value={form.identity.links.email}
              onChange={(e) =>
                updateIdentity({
                  links: { ...form.identity.links, email: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-mono text-ink-muted">
              Resume URL or PDF Upload
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={form.identity.links.resume}
                onChange={(e) =>
                  updateIdentity({
                    links: { ...form.identity.links, resume: e.target.value },
                  })
                }
                className="flex-1 min-w-0 px-3 py-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
              />
              <label
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded border border-hairline bg-surface hover:border-hairline-hover text-xs font-mono text-ink transition-colors shrink-0 ${
                  uploadingResume ? "opacity-60 pointer-events-none" : "cursor-pointer"
                }`}
              >
                <Upload className="w-3.5 h-3.5 text-accent-text" />
                <span>{uploadingResume ? "Uploading..." : "Upload PDF"}</span>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handleResumeUpload}
                  disabled={uploadingResume}
                  className="sr-only"
                />
              </label>
            </div>
          </div>
          <div className="space-y-1 sm:col-span-2">
            <label className="block text-[11px] font-mono text-ink-muted">Engineer Pitch</label>
            <textarea
              rows={2}
              value={form.identity.engineerPitch}
              onChange={(e) => updateIdentity({ engineerPitch: e.target.value })}
              className="w-full p-2.5 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
            />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <label className="block text-[11px] font-mono text-ink-muted">Recruiter Pitch</label>
            <textarea
              rows={2}
              value={form.identity.recruiterPitch}
              onChange={(e) => updateIdentity({ recruiterPitch: e.target.value })}
              className="w-full p-2.5 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
            />
          </div>
        </div>
      </div>

      {/* Work Experience */}
      <div className="rounded-lg border border-hairline bg-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline/80 pb-2">
          <div>
            <div className="text-xs font-mono text-ink-muted">WORK EXPERIENCE &amp; TRACK RECORD</div>
            <p className="text-[11px] text-ink-muted">
              Replace sample roles with your real jobs, internships, or leadership roles.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {form.experience.length > 0 && (
              <button
                type="button"
                onClick={clearAllExperience}
                className="px-2.5 py-1 rounded border border-hairline hover:border-hairline-hover font-mono text-xs text-ink-muted hover:text-ink transition-colors"
              >
                Clear All
              </button>
            )}
            <button
              type="button"
              onClick={addExperience}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-accent-border bg-accent-surface font-mono text-xs text-accent-text"
            >
              <Plus className="w-3 h-3" />
              <span>Add Role</span>
            </button>
          </div>
        </div>

        {form.experience.length === 0 ? (
          <div className="text-xs font-mono text-ink-muted py-2">
            No experience entries yet. Click &ldquo;Add Role&rdquo; to add your first role.
          </div>
        ) : (
          <div className="space-y-3">
            {form.experience.map((entry, idx) => (
              <div
                key={`exp-${idx}`}
                className="p-3.5 rounded border border-hairline bg-surface-subtle space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-ink-muted">Role #{idx + 1}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => moveExperience(idx, -1)}
                      disabled={idx === 0}
                      className="p-1 rounded border border-hairline text-ink-muted hover:text-ink disabled:opacity-30"
                      aria-label="Move role up"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveExperience(idx, 1)}
                      disabled={idx === form.experience.length - 1}
                      className="p-1 rounded border border-hairline text-ink-muted hover:text-ink disabled:opacity-30"
                      aria-label="Move role down"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeExperience(idx)}
                      className="p-1 text-red-600 dark:text-red-400 hover:opacity-80"
                      aria-label="Remove role"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-mono text-ink-muted">Role / Title</label>
                    <input
                      type="text"
                      value={entry.title}
                      onChange={(e) => updateExperience(idx, { title: e.target.value })}
                      placeholder="e.g. Software Engineer Intern"
                      className="w-full px-2.5 py-1.5 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[10px] font-mono text-ink-muted">
                      Company / Organization
                    </label>
                    <input
                      type="text"
                      value={entry.organization}
                      onChange={(e) => updateExperience(idx, { organization: e.target.value })}
                      placeholder="e.g. Acme Corp"
                      className="w-full px-2.5 py-1.5 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[10px] font-mono text-ink-muted">Period</label>
                    <input
                      type="text"
                      value={entry.period}
                      onChange={(e) => updateExperience(idx, { period: e.target.value })}
                      placeholder="e.g. May 2025 — Present"
                      className="w-full px-2.5 py-1.5 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-mono text-ink-muted">
                      Engineer Mode Bullets (one per line)
                    </label>
                    <textarea
                      rows={3}
                      value={entry.engineerBullets.join("\n")}
                      onChange={(e) =>
                        updateExperience(idx, { engineerBullets: e.target.value.split("\n") })
                      }
                      placeholder="Built X with Y reducing p95 latency by Z%..."
                      className="w-full p-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[10px] font-mono text-ink-muted">
                      Recruiter Mode Bullets (one per line)
                    </label>
                    <textarea
                      rows={3}
                      value={entry.recruiterBullets.join("\n")}
                      onChange={(e) =>
                        updateExperience(idx, { recruiterBullets: e.target.value.split("\n") })
                      }
                      placeholder="Delivered customer-facing feature improving retention..."
                      className="w-full p-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink focus:outline-none focus:border-hairline-hover"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* LinkedIn Highlights */}
      <div className="rounded-lg border border-hairline bg-surface p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-hairline/80 pb-2">
          <div>
            <div className="text-xs font-mono text-ink-muted">LINKEDIN FEATURED POSTS</div>
            <p className="text-[11px] text-ink-muted">
              LinkedIn restricts public API scraping — pin your key LinkedIn posts here to display on Home.
            </p>
          </div>
          <button
            type="button"
            onClick={addLinkedInHighlight}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-accent-border bg-accent-surface font-mono text-xs text-accent-text"
          >
            <Plus className="w-3 h-3" />
            <span>Add Post</span>
          </button>
        </div>

        {form.linkedinHighlights.length === 0 ? (
          <div className="text-xs font-mono text-ink-muted py-2">
            No LinkedIn highlights pinned yet.
          </div>
        ) : (
          <div className="space-y-3">
            {form.linkedinHighlights.map((item, idx) => (
              <div
                key={item.id}
                className="p-3.5 rounded border border-hairline bg-surface-subtle space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-ink-muted">Post #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => removeHighlight(idx)}
                    className="text-red-600 dark:text-red-400 hover:opacity-80"
                    aria-label="Remove LinkedIn highlight"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) => updateHighlight(idx, { title: e.target.value })}
                    placeholder="Post headline..."
                    className="sm:col-span-2 px-2.5 py-1.5 rounded border border-hairline bg-canvas text-xs font-mono text-ink"
                  />
                  <input
                    type="date"
                    value={item.date}
                    onChange={(e) => updateHighlight(idx, { date: e.target.value })}
                    className="px-2.5 py-1.5 rounded border border-hairline bg-canvas text-xs font-mono text-ink"
                  />
                  <input
                    type="url"
                    value={item.url}
                    onChange={(e) => updateHighlight(idx, { url: e.target.value })}
                    placeholder="https://linkedin.com/posts/..."
                    className="sm:col-span-3 px-2.5 py-1.5 rounded border border-hairline bg-canvas text-xs font-mono text-ink"
                  />
                  <textarea
                    rows={2}
                    value={item.summary}
                    onChange={(e) => updateHighlight(idx, { summary: e.target.value })}
                    placeholder="Key takeaway..."
                    className="sm:col-span-3 p-2 rounded border border-hairline bg-canvas text-xs font-mono text-ink"
                  />
                </div>
              </div>
            ))}
          </div>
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

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded border border-accent-border bg-accent-surface hover:border-accent font-mono text-xs text-accent-text transition-colors disabled:opacity-50"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? "Saving..." : "Save Profile & Revalidate"}</span>
        </button>
      </div>
    </form>
  );
}

