import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, ExternalLink } from "lucide-react";
import { GithubIcon } from "@/components/ui/Icons";
import { getAllProjects, getProjectBySlug } from "@/lib/mdx";
import { renderMdx } from "@/lib/renderMdx";

interface ProjectPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const projects = await getAllProjects();
  return projects.map((p) => ({
    slug: p.frontmatter.slug,
  }));
}

export async function generateMetadata(props: ProjectPageProps): Promise<Metadata> {
  "use cache";
  const { slug } = await props.params;
  cacheTag("projects", `project-${slug}`);
  cacheLife("minutes");
  const project = await getProjectBySlug(slug);

  if (!project) {
    return {
      title: "Project Not Found",
    };
  }

  return {
    title: `${project.frontmatter.title} — Harsh Raval`,
    description: project.frontmatter.summary,
  };
}

export default async function ProjectPage(props: ProjectPageProps) {
  "use cache";
  const { slug } = await props.params;
  cacheTag("projects", `project-${slug}`);
  cacheLife("minutes");
  const project = await getProjectBySlug(slug);

  if (!project) {
    notFound();
  }

  const { frontmatter, content } = project;
  const renderedContent = await renderMdx(content);

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      {/* Breadcrumb Navigation */}
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Projects</span>
        </Link>
      </div>

      {/* Header & Title */}
      <header className="space-y-4 border-b border-hairline/80 pb-8">
        <div className="flex items-center gap-2 text-xs font-mono text-ink-muted">
          <span className="text-accent-text font-medium">/{frontmatter.slug}</span>
          <span className="text-hairline-hover">&bull;</span>
          <span className="tabular-nums">{frontmatter.date}</span>
          <span className="text-hairline-hover">&bull;</span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] bg-surface-elevated border border-hairline text-ink-secondary">
            {frontmatter.status}
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
          {frontmatter.title}
        </h1>

        <p className="text-base text-ink-secondary leading-relaxed">
          {frontmatter.summary}
        </p>

        {/* Stack & Links Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
            {frontmatter.stack.map((item) => (
              <span
                key={item}
                className="px-2 py-0.5 rounded bg-surface-elevated border border-hairline text-ink-secondary"
              >
                {item}
              </span>
            ))}
          </div>

          <div className="flex items-center gap-4 text-xs font-mono">
            {frontmatter.repoUrl && (
              <a
                href={frontmatter.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-ink-muted hover:text-ink transition-colors"
              >
                <GithubIcon className="w-3.5 h-3.5" />
                <span>Source</span>
                <ArrowUpRight className="w-3 h-3" />
              </a>
            )}
            {frontmatter.liveUrl && (
              <a
                href={frontmatter.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-accent-text hover:text-accent transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Live Demo</span>
                <ArrowUpRight className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>
      </header>

      {/* Horizontal Key Metrics Strip */}
      {frontmatter.metrics.length > 0 && (
        <section className="p-4 rounded-lg border border-hairline bg-surface space-y-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted">
            Key Performance Metrics
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            {frontmatter.metrics.map((metric) => (
              <div
                key={metric}
                className="p-2.5 rounded border border-accent-border bg-accent-surface font-mono text-xs tabular-nums text-accent-text text-center font-medium"
              >
                {metric}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* MDX Content */}
      <section className="max-w-none pt-2">
        {renderedContent}
      </section>

      {/* Footer Return Link */}
      <div className="pt-10 border-t border-hairline/80 flex items-center justify-between text-xs font-mono text-ink-muted">
        <Link
          href="/"
          className="hover:text-ink transition-colors inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to Home</span>
        </Link>
        <span>Harsh Raval &bull; Case Study</span>
      </div>
    </article>
  );
}
