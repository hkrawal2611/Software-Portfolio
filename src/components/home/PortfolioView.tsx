"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowUpRight, Mail, FileText, ArrowRight, ShieldCheck, Cpu } from "lucide-react";
import { GithubIcon, LinkedinIcon } from "@/components/ui/Icons";
import { cn } from "@/lib/utils";
import type { ProfileIdentity, ExperienceEntry, TechRadarItem } from "@/data/profile";
import type { ProjectFrontmatter } from "@/lib/mdx";

type PortfolioMode = "engineer" | "recruiter";

interface PortfolioViewProps {
  identity: ProfileIdentity;
  experience: ExperienceEntry[];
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
  techRadar,
  projects,
}: PortfolioViewProps) {
  const mode = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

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
        <div className="inline-flex items-center gap-2.5 px-3 py-1 rounded-full border border-zinc-800 bg-[#111113] text-xs font-mono text-zinc-400">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span className="text-zinc-300">{identity.availability}</span>
          <span className="text-zinc-600">&bull;</span>
          <span className="text-zinc-500">{identity.location}</span>
        </div>

        {/* Identity Headings */}
        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-50">
            {identity.name}
          </h1>
          <p className="text-base sm:text-lg font-mono text-emerald-400 tracking-tight">
            {identity.role}
          </p>
        </div>

        {/* Dynamic Pitch Line */}
        <p className="text-sm sm:text-base text-zinc-300 max-w-3xl leading-relaxed">
          {mode === "engineer" ? identity.engineerPitch : identity.recruiterPitch}
        </p>

        {/* Links & Quick Actions */}
        <div className="flex flex-wrap items-center gap-4 text-xs font-mono pt-1">
          <a
            href={identity.links.github}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-zinc-400 hover:text-zinc-100 transition-colors"
          >
            <GithubIcon className="w-3.5 h-3.5" />
            <span>GitHub</span>
          </a>
          <a
            href={identity.links.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-zinc-400 hover:text-zinc-100 transition-colors"
          >
            <LinkedinIcon className="w-3.5 h-3.5" />
            <span>LinkedIn</span>
          </a>
          <a
            href={identity.links.email}
            className="flex items-center gap-1.5 text-zinc-400 hover:text-zinc-100 transition-colors"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Email</span>
          </a>
          <a
            href={identity.links.resume}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Resume (PDF)</span>
          </a>
        </div>

        {/* Mode Switcher Pill */}
        <div className="pt-4 border-t border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs font-mono text-zinc-500 flex items-center gap-2">
            {mode === "engineer" ? (
              <>
                <Cpu className="w-3.5 h-3.5 text-emerald-500" />
                <span>Showing deep architecture, trade-offs & ADRs</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>Showing business outcomes, high-signal metrics & impact</span>
              </>
            )}
          </div>

          <div
            className="inline-flex items-center p-1 rounded-lg border border-zinc-800 bg-[#111113] self-start sm:self-auto"
            role="group"
            aria-label="Portfolio Perspective Switcher"
          >
            <button
              type="button"
              onClick={() => handleModeChange("engineer")}
              className={cn(
                "px-3 py-1 text-xs font-mono rounded-md transition-all",
                mode === "engineer"
                  ? "bg-zinc-800 text-zinc-100 font-medium border border-zinc-700/60 shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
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
                  ? "bg-zinc-800 text-zinc-100 font-medium border border-zinc-700/60 shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              )}
            >
              Recruiter
            </button>
          </div>
        </div>
      </section>

      {/* Featured Projects Section */}
      <section className="space-y-6">
        <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
          <h2 className="text-xs font-mono uppercase tracking-wider text-zinc-500">
            {mode === "engineer" ? "Architecture & Case Studies" : "Key Engineering Impact"}
          </h2>
          <span className="text-xs font-mono text-zinc-600 tabular-nums">
            0{projects.length} case studies
          </span>
        </div>

        <div className="space-y-6">
          {projects.map((project) => (
            <article
              key={project.slug}
              className="group p-6 rounded-lg border border-zinc-800 bg-[#111113] hover:border-zinc-700 transition-colors space-y-4"
            >
              {/* Card Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-mono text-zinc-500">
                    <span className="text-emerald-400 font-medium">/{project.slug}</span>
                    <span className="text-zinc-700">&bull;</span>
                    <span className="tabular-nums">{project.date}</span>
                    <span className="text-zinc-700">&bull;</span>
                    <span className="text-zinc-400">{project.status}</span>
                  </div>
                  <h3 className="text-base sm:text-lg font-medium text-zinc-100 group-hover:text-emerald-400 transition-colors">
                    <Link href={`/projects/${project.slug}`}>{project.title}</Link>
                  </h3>
                </div>

                <div className="flex items-center gap-3 text-xs font-mono">
                  {project.repoUrl && (
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-zinc-500 hover:text-zinc-300 transition-colors flex items-center gap-1"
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
                      className="text-zinc-500 hover:text-zinc-300 transition-colors flex items-center gap-1"
                    >
                      <span>Demo</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>

              {/* Summary or Recruiter Pitch */}
              <p className="text-sm text-zinc-300 leading-relaxed">
                {mode === "recruiter" ? project.recruiterImpact : project.summary}
              </p>

              {/* In Engineer Mode: Architecture Note */}
              {mode === "engineer" && (
                <div className="p-3 rounded border border-zinc-800/80 bg-zinc-950/60 text-xs space-y-1">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                    System Architecture
                  </span>
                  <p className="text-zinc-400 leading-relaxed">{project.architectureNote}</p>
                </div>
              )}

              {/* Metrics Ribbon */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {project.metrics.map((metric) => (
                  <span
                    key={metric}
                    className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-mono tabular-nums bg-emerald-950/30 text-emerald-400 border border-emerald-900/40"
                  >
                    {metric}
                  </span>
                ))}
              </div>

              {/* Stack & Read More */}
              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-zinc-800/60 text-xs">
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-zinc-500">
                  {project.stack.map((tech) => (
                    <span
                      key={tech}
                      className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400"
                    >
                      {tech}
                    </span>
                  ))}
                </div>

                <Link
                  href={`/projects/${project.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-mono text-zinc-400 hover:text-emerald-400 transition-colors self-start sm:self-auto"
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
        <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
          <h2 className="text-xs font-mono uppercase tracking-wider text-zinc-500">
            Experience & Track Record
          </h2>
          <span className="text-xs font-mono text-zinc-600">Chronological</span>
        </div>

        <div className="relative pl-6 border-l border-zinc-800 space-y-10">
          {experience.map((entry, idx) => (
            <div key={idx} className="relative space-y-2">
              {/* Hairline timeline node */}
              <div className="absolute -left-[31px] top-1.5 h-2.5 w-2.5 rounded-full border border-zinc-700 bg-[#09090B]" />

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <div>
                  <h3 className="text-sm font-medium text-zinc-100">{entry.title}</h3>
                  <div className="text-xs font-mono text-zinc-400">{entry.organization}</div>
                </div>
                <span className="text-xs font-mono tabular-nums text-zinc-500">
                  {entry.period}
                </span>
              </div>

              {/* Bullets based on active mode */}
              <ul className="list-disc list-outside pl-4 space-y-1.5 text-xs text-zinc-300 leading-relaxed pt-1">
                {(mode === "engineer" ? entry.engineerBullets : entry.recruiterBullets).map(
                  (bullet, bIdx) => (
                    <li key={bIdx}>{bullet}</li>
                  )
                )}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Tech Radar / Core Capabilities Section */}
      <section className="space-y-6">
        <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
          <h2 className="text-xs font-mono uppercase tracking-wider text-zinc-500">
            {mode === "engineer" ? "Tech Radar (Evaluation Matrix)" : "Core Technology Stack"}
          </h2>
          <span className="text-xs font-mono text-zinc-600">Zero Percentage Bars</span>
        </div>

        {mode === "engineer" ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Adopt Column */}
            <div className="rounded-lg border border-zinc-800 bg-[#111113] p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2">
                <span className="text-xs font-mono font-medium text-emerald-400">Adopt</span>
                <span className="text-[10px] font-mono text-zinc-500 uppercase">Production</span>
              </div>
              <p className="text-[11px] text-zinc-500 leading-relaxed">
                Core daily foundation. Battle-tested across mission-critical systems.
              </p>
              <div className="space-y-3 pt-1">
                {adoptItems.map((item) => (
                  <div key={item.name} className="space-y-0.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-zinc-200">{item.name}</span>
                      <span className="text-[10px] font-mono text-zinc-600">{item.category}</span>
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">{item.note}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Trial Column */}
            <div className="rounded-lg border border-zinc-800 bg-[#111113] p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2">
                <span className="text-xs font-mono font-medium text-zinc-200">Trial</span>
                <span className="text-[10px] font-mono text-zinc-500 uppercase">Active Eval</span>
              </div>
              <p className="text-[11px] text-zinc-500 leading-relaxed">
                Evaluating in prototypes and non-critical workflows to solve targeted problems.
              </p>
              <div className="space-y-3 pt-1">
                {trialItems.map((item) => (
                  <div key={item.name} className="space-y-0.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-zinc-200">{item.name}</span>
                      <span className="text-[10px] font-mono text-zinc-600">{item.category}</span>
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">{item.note}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Assess Column */}
            <div className="rounded-lg border border-zinc-800 bg-[#111113] p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2">
                <span className="text-xs font-mono font-medium text-zinc-400">Assess</span>
                <span className="text-[10px] font-mono text-zinc-500 uppercase">Research</span>
              </div>
              <p className="text-[11px] text-zinc-500 leading-relaxed">
                Monitoring technical evolution, benchmark papers, and early-stage tools.
              </p>
              <div className="space-y-3 pt-1">
                {assessItems.map((item) => (
                  <div key={item.name} className="space-y-0.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-zinc-200">{item.name}</span>
                      <span className="text-[10px] font-mono text-zinc-600">{item.category}</span>
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">{item.note}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-zinc-800 bg-[#111113] p-6 space-y-4">
            <p className="text-xs text-zinc-400 leading-relaxed">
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
                  <div className="text-xs font-mono text-zinc-400 font-medium">{grp.cat}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {grp.items.map((skill) => (
                      <span
                        key={skill}
                        className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-xs font-mono text-zinc-300"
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
    </div>
  );
}
