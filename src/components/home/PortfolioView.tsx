"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Mail,
  FileText,
  ArrowRight,
  ShieldCheck,
  Cpu,
  Copy,
  Check,
} from "lucide-react";
import { GithubIcon, LinkedinIcon } from "@/components/ui/Icons";
import { cn } from "@/lib/utils";
import type {
  ProfileIdentity,
  ExperienceEntry,
  LinkedInHighlight,
  TechRadarItem,
} from "@/data/profile";
import type { ProjectFrontmatter } from "@/lib/mdx";

type PortfolioMode = "engineer" | "recruiter";

interface PortfolioViewProps {
  identity: ProfileIdentity;
  experience: ExperienceEntry[];
  linkedinHighlights?: LinkedInHighlight[];
  techRadar: TechRadarItem[];
  projects: ProjectFrontmatter[];
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("portfolio_mode_change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("portfolio_mode_change", callback);
  };
}

function getSnapshot(): PortfolioMode {
  try {
    const stored = localStorage.getItem("portfolio_mode");
    if (stored === "recruiter" || stored === "engineer") {
      return stored;
    }
  } catch {
    // LocalStorage unavailable, keep default
  }
  return "engineer";
}

function getServerSnapshot(): PortfolioMode {
  return "engineer";
}

export function PortfolioView({
  identity,
  experience,
  linkedinHighlights = [],
  techRadar,
  projects,
}: PortfolioViewProps) {
  const mode = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [copiedEmail, setCopiedEmail] = useState(false);

  async function handleCopyEmail() {
    const rawEmail = identity.links.email.replace(/^mailto:/i, "").trim();
    if (!rawEmail) return;
    try {
      await navigator.clipboard.writeText(rawEmail);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      // Clipboard API unavailable; mailto link remains functional
    }
  }

  const handleModeChange = (newMode: PortfolioMode) => {
    try {
      localStorage.setItem("portfolio_mode", newMode);
      window.dispatchEvent(new Event("portfolio_mode_change"));
    } catch {
      // Ignore
    }
  };

  const adoptItems = techRadar.filter((i) => i.status === "Adopt");
  const trialItems = techRadar.filter((i) => i.status === "Trial");
  const assessItems = techRadar.filter((i) => i.status === "Assess");

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-20 space-y-16">
      {/* Hero Section */}
      <section className="space-y-6">
        {/* Availability Badge */}
        <div className="inline-flex items-center gap-2.5 px-3 py-1 rounded-full border border-hairline bg-surface text-xs font-mono text-ink-muted">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-accent" />
          </span>
          <span className="text-ink-secondary">{identity.availability}</span>
          <span className="text-hairline-hover">&bull;</span>
          <span className="text-ink-muted">{identity.location}</span>
        </div>

        {/* Identity Headings */}
        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
            {identity.name}
          </h1>
          <p className="text-base sm:text-lg font-mono text-accent-text tracking-tight">
            {identity.role}
          </p>
        </div>

        {/* Dynamic Pitch Line */}
        <p className="text-sm sm:text-base text-ink-secondary max-w-3xl leading-relaxed">
          {mode === "engineer" ? identity.engineerPitch : identity.recruiterPitch}
        </p>

        {/* Links & Quick Actions */}
        <div className="flex flex-wrap items-center gap-4 text-xs font-mono pt-1">
          <a
            href={identity.links.github}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-ink-muted hover:text-ink transition-colors"
          >
            <GithubIcon className="w-3.5 h-3.5" />
            <span>GitHub</span>
          </a>
          <a
            href={identity.links.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-ink-muted hover:text-ink transition-colors"
          >
            <LinkedinIcon className="w-3.5 h-3.5" />
            <span>LinkedIn</span>
          </a>
          <div className="flex items-center gap-1.5">
            <a
              href={identity.links.email}
              className="flex items-center gap-1.5 text-ink-muted hover:text-ink transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email</span>
            </a>
            <button
              type="button"
              onClick={handleCopyEmail}
              title={`Copy ${identity.links.email.replace(/^mailto:/i, "")}`}
              aria-label="Copy email address"
              className="p-0.5 rounded text-ink-muted hover:text-ink transition-colors"
            >
              {copiedEmail ? (
                <Check className="w-3 h-3 text-accent-text" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
            </button>
          </div>
          <a
            href={identity.links.resume}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-accent-text hover:text-accent transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Resume (PDF)</span>
          </a>
        </div>

        {/* Mode Switcher Pill */}
        <div className="pt-4 border-t border-hairline/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs font-mono text-ink-muted flex items-center gap-2">
            {mode === "engineer" ? (
              <>
                <Cpu className="w-3.5 h-3.5 text-accent" />
                <span>Showing deep architecture, trade-offs &amp; ADRs</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-3.5 h-3.5 text-accent" />
                <span>Showing business outcomes, high-signal metrics &amp; impact</span>
              </>
            )}
          </div>

          <div
            className="inline-flex items-center p-1 rounded-lg border border-hairline bg-surface self-start sm:self-auto"
            role="group"
            aria-label="Portfolio Perspective Switcher"
          >
            <button
              type="button"
              onClick={() => handleModeChange("engineer")}
              className={cn(
                "px-3 py-1 text-xs font-mono rounded-md transition-all",
                mode === "engineer"
                  ? "bg-surface-elevated text-ink font-medium border border-hairline-hover/80"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              Engineer
            </button>
            <button
              type="button"
              onClick={() => handleModeChange("recruiter")}
              className={cn(
                "px-3 py-1 text-xs font-mono rounded-md transition-all",
                mode === "recruiter"
                  ? "bg-surface-elevated text-ink font-medium border border-hairline-hover/80"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              Recruiter
            </button>
          </div>
        </div>
      </section>

      {/* Featured Projects Section */}
      <section className="space-y-6">
        <div className="flex items-center justify-between border-b border-hairline/80 pb-3">
          <h2 className="text-xs font-mono uppercase tracking-wider text-ink-muted">
            {mode === "engineer" ? "Architecture & Case Studies" : "Key Engineering Impact"}
          </h2>
          <span className="text-xs font-mono text-ink-muted tabular-nums">
            0{projects.length} case studies
          </span>
        </div>

        <div className="space-y-6">
          {projects.map((project) => (
            <article
              key={project.slug}
              className="group p-6 rounded-lg border border-hairline bg-surface hover:border-hairline-hover transition-colors space-y-4"
            >
              {/* Card Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-mono text-ink-muted">
                    <span className="text-accent-text font-medium">/{project.slug}</span>
                    <span className="text-hairline-hover">&bull;</span>
                    <span className="tabular-nums">{project.date}</span>
                    <span className="text-hairline-hover">&bull;</span>
                    <span className="text-ink-secondary">{project.status}</span>
                  </div>
                  <h3 className="text-base sm:text-lg font-medium text-ink group-hover:text-accent-text transition-colors">
                    <Link href={`/projects/${project.slug}`}>{project.title}</Link>
                  </h3>
                </div>

                <div className="flex items-center gap-3 text-xs font-mono">
                  {project.repoUrl && (
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-ink-muted hover:text-ink transition-colors flex items-center gap-1"
                    >
                      <span>Code</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </a>
                  )}
                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-ink-muted hover:text-ink transition-colors flex items-center gap-1"
                    >
                      <span>Demo</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>

              {/* Summary or Recruiter Pitch */}
              <p className="text-sm text-ink-secondary leading-relaxed">
                {mode === "recruiter" ? project.recruiterImpact : project.summary}
              </p>

              {/* In Engineer Mode: Architecture Note */}
              {mode === "engineer" && (
                <div className="p-3 rounded border border-hairline/80 bg-surface-subtle text-xs space-y-1">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                    System Architecture
                  </span>
                  <p className="text-ink-secondary leading-relaxed">{project.architectureNote}</p>
                </div>
              )}

              {/* Metrics Ribbon */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {project.metrics.map((metric) => (
                  <span
                    key={metric}
                    className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-mono tabular-nums bg-accent-surface text-accent-text border border-accent-border"
                  >
                    {metric}
                  </span>
                ))}
              </div>

              {/* Stack & Read More */}
              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-hairline/60 text-xs">
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-ink-muted">
                  {project.stack.map((tech) => (
                    <span
                      key={tech}
                      className="px-2 py-0.5 rounded bg-surface-elevated border border-hairline text-ink-secondary"
                    >
                      {tech}
                    </span>
                  ))}
                </div>

                <Link
                  href={`/projects/${project.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-mono text-ink-muted hover:text-accent-text transition-colors self-start sm:self-auto"
                >
                  <span>
                    {mode === "engineer"
                      ? "Read Architecture & ADRs"
                      : "View Case Study"}
                  </span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Experience Section */}
      <section className="space-y-6">
        <div className="flex items-center justify-between border-b border-hairline/80 pb-3">
          <h2 className="text-xs font-mono uppercase tracking-wider text-ink-muted">
            Experience &amp; Track Record
          </h2>
          <span className="text-xs font-mono text-ink-muted">Chronological</span>
        </div>

        {experience.length === 0 ? (
          <div className="rounded-lg border border-hairline bg-surface p-5 text-xs font-mono text-ink-muted">
            No experience entries published yet.
          </div>
        ) : (
          <div className="relative pl-6 border-l border-hairline space-y-10">
            {experience.map((entry, idx) => (
              <div key={idx} className="relative space-y-2">
                {/* Hairline timeline node */}
                <div className="absolute -left-[31px] top-1.5 h-2.5 w-2.5 rounded-full border border-hairline-hover bg-canvas" />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div>
                    <h3 className="text-sm font-medium text-ink">{entry.title}</h3>
                    <div className="text-xs font-mono text-ink-muted">{entry.organization}</div>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-ink-muted">
                    {entry.period}
                  </span>
                </div>

                {/* Bullets based on active mode (fall back if only one variant is populated) */}
                <ul className="list-disc list-outside pl-4 space-y-1.5 text-xs text-ink-secondary leading-relaxed pt-1">
                  {(mode === "engineer"
                    ? entry.engineerBullets.length > 0
                      ? entry.engineerBullets
                      : entry.recruiterBullets
                    : entry.recruiterBullets.length > 0
                      ? entry.recruiterBullets
                      : entry.engineerBullets
                  ).map((bullet, bIdx) => (
                    <li key={bIdx}>{bullet}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Tech Radar / Core Capabilities Section */}
      <section className="space-y-6">
        <div className="flex items-center justify-between border-b border-hairline/80 pb-3">
          <h2 className="text-xs font-mono uppercase tracking-wider text-ink-muted">
            {mode === "engineer" ? "Tech Radar (Evaluation Matrix)" : "Core Technology Stack"}
          </h2>
          <span className="text-xs font-mono text-ink-muted">Zero Percentage Bars</span>
        </div>

        {mode === "engineer" ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Adopt Column */}
            <div className="rounded-lg border border-hairline bg-surface p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-hairline/80 pb-2">
                <span className="text-xs font-mono font-medium text-accent-text">Adopt</span>
                <span className="text-[10px] font-mono text-ink-muted uppercase">Production</span>
              </div>
              <p className="text-[11px] text-ink-muted leading-relaxed">
                Core daily foundation. Battle-tested across mission-critical systems.
              </p>
              <div className="space-y-3 pt-1">
                {adoptItems.map((item) => (
                  <div key={item.name} className="space-y-0.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-ink">{item.name}</span>
                      <span className="text-[10px] font-mono text-ink-muted">{item.category}</span>
                    </div>
                    <p className="text-[11px] text-ink-secondary leading-relaxed">{item.note}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Trial Column */}
            <div className="rounded-lg border border-hairline bg-surface p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-hairline/80 pb-2">
                <span className="text-xs font-mono font-medium text-ink">Trial</span>
                <span className="text-[10px] font-mono text-ink-muted uppercase">Active Eval</span>
              </div>
              <p className="text-[11px] text-ink-muted leading-relaxed">
                Evaluating in prototypes and non-critical workflows to solve targeted problems.
              </p>
              <div className="space-y-3 pt-1">
                {trialItems.map((item) => (
                  <div key={item.name} className="space-y-0.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-ink">{item.name}</span>
                      <span className="text-[10px] font-mono text-ink-muted">{item.category}</span>
                    </div>
                    <p className="text-[11px] text-ink-secondary leading-relaxed">{item.note}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Assess Column */}
            <div className="rounded-lg border border-hairline bg-surface p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-hairline/80 pb-2">
                <span className="text-xs font-mono font-medium text-ink-secondary">Assess</span>
                <span className="text-[10px] font-mono text-ink-muted uppercase">Research</span>
              </div>
              <p className="text-[11px] text-ink-muted leading-relaxed">
                Monitoring technical evolution, benchmark papers, and early-stage tools.
              </p>
              <div className="space-y-3 pt-1">
                {assessItems.map((item) => (
                  <div key={item.name} className="space-y-0.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-ink">{item.name}</span>
                      <span className="text-[10px] font-mono text-ink-muted">{item.category}</span>
                    </div>
                    <p className="text-[11px] text-ink-secondary leading-relaxed">{item.note}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-hairline bg-surface p-6 space-y-4">
            <p className="text-xs text-ink-muted leading-relaxed">
              Consolidated competencies organized by operational domain:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              {[
                {
                  cat: "Languages & Frameworks",
                  items: ["Python", "TypeScript", "Next.js", "SQL", "FastAPI"],
                },
                {
                  cat: "Data & Systems",
                  items: ["PostgreSQL", "PySpark", "Delta Lake", "Redis", "Kafka"],
                },
                {
                  cat: "AI & Orchestration",
                  items: ["LangGraph", "vLLM", "Hugging Face", "Model Quantization", "AST Validation"],
                },
                {
                  cat: "Infra & DevOps",
                  items: ["Docker", "Linux (Ubuntu/Debian)", "CI/CD", "OpenTelemetry", "Proxmox"],
                },
              ].map((grp) => (
                <div key={grp.cat} className="space-y-2">
                  <div className="text-xs font-mono text-ink-secondary font-medium">{grp.cat}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {grp.items.map((skill) => (
                      <span
                        key={skill}
                        className="px-2 py-0.5 rounded bg-surface-elevated border border-hairline text-xs font-mono text-ink-secondary"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* LinkedIn Highlights Section (when configured in /admin) */}
      {linkedinHighlights.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-center justify-between border-b border-hairline/80 pb-3">
            <h2 className="text-xs font-mono uppercase tracking-wider text-ink-muted">
              Featured LinkedIn Posts &amp; Highlights
            </h2>
            <span className="text-xs font-mono text-ink-muted tabular-nums">
              {linkedinHighlights.length} pinned
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {linkedinHighlights.map((item) => (
              <a
                key={item.id}
                href={item.url || identity.links.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="group p-5 rounded-lg border border-hairline bg-surface hover:border-hairline-hover transition-colors flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs font-mono text-ink-muted">
                    <span className="inline-flex items-center gap-1.5 text-accent-text">
                      <LinkedinIcon className="w-3 h-3" />
                      <span>LinkedIn</span>
                    </span>
                    <span className="tabular-nums">{item.date}</span>
                  </div>
                  <h3 className="text-sm font-medium text-ink group-hover:text-accent-text transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-xs text-ink-secondary leading-relaxed">{item.summary}</p>
                </div>
                <div className="inline-flex items-center gap-1 text-[11px] font-mono text-ink-muted group-hover:text-ink transition-colors">
                  <span>View Post</span>
                  <ArrowUpRight className="w-3 h-3" />
                </div>
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
