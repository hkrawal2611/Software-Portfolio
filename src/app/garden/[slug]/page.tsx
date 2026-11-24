import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { getAllGardenEntries, getGardenEntryBySlug } from "@/lib/mdx";
import { renderMdx } from "@/lib/renderMdx";
import { cn } from "@/lib/utils";
import type { GardenKind } from "@/types/activity";

interface GardenEntryPageProps {
  params: Promise<{ slug: string }>;
}

function getKindBadgeStyle(kind: GardenKind): string {
  if (kind === "postmortem") {
    return "border-zinc-700 bg-zinc-900 text-zinc-200";
  }
  if (kind === "til") {
    return "border-emerald-900/50 bg-emerald-950/30 text-emerald-400";
  }
  return "border-zinc-800 bg-zinc-900/80 text-zinc-400";
}

function getKindLabel(kind: GardenKind): string {
  if (kind === "postmortem") return "post-mortem";
  if (kind === "til") return "til";
  return "note";
}

export async function generateStaticParams() {
  const entries = await getAllGardenEntries();
  return entries.map((entry) => ({
    slug: entry.frontmatter.slug,
  }));
}

export async function generateMetadata(props: GardenEntryPageProps): Promise<Metadata> {
  "use cache";
  const { slug } = await props.params;
  const entry = await getGardenEntryBySlug(slug);

  if (!entry) {
    return {
      title: "Entry Not Found",
    };
  }

  return {
    title: `${entry.frontmatter.title} — Digital Garden`,
    description: entry.frontmatter.summary,
  };
}

export default async function GardenEntryPage(props: GardenEntryPageProps) {
  "use cache";
  const { slug } = await props.params;
  const entry = await getGardenEntryBySlug(slug);

  if (!entry) {
    notFound();
  }

  const allEntries = await getAllGardenEntries();
  const currentIndex = allEntries.findIndex((item) => item.frontmatter.slug === slug);
  const newerEntry = currentIndex > 0 ? allEntries[currentIndex - 1].frontmatter : null;
  const olderEntry =
    currentIndex >= 0 && currentIndex < allEntries.length - 1
      ? allEntries[currentIndex + 1].frontmatter
      : null;

  const { frontmatter, content } = entry;
  const renderedContent = await renderMdx(content);

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      {/* Breadcrumb Navigation */}
      <div>
        <Link
          href="/garden"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-500 hover:text-zinc-200 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Garden</span>
        </Link>
      </div>

      {/* Metadata Header */}
      <header className="space-y-4 border-b border-zinc-800/80 pb-8">
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-zinc-500">
          <time dateTime={frontmatter.date} className="tabular-nums text-zinc-300">
            {frontmatter.date}
          </time>
          <span className="text-zinc-700">&bull;</span>
          <span
            className={cn(
              "px-2 py-0.5 rounded border text-[10px] uppercase tracking-wide",
              getKindBadgeStyle(frontmatter.kind)
            )}
          >
            {getKindLabel(frontmatter.kind)}
          </span>
          <span className="text-zinc-700">&bull;</span>
          <span className="tabular-nums text-zinc-400">{frontmatter.readingTime}</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-50">
          {frontmatter.title}
        </h1>

        <p className="text-base text-zinc-300 leading-relaxed">{frontmatter.summary}</p>

        {frontmatter.tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {frontmatter.tags.map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 font-mono text-xs text-zinc-400"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </header>

      {/* MDX Body */}
      <section className="prose prose-invert max-w-none pt-2">{renderedContent}</section>

      {/* Previous / Next Navigation */}
      <nav
        aria-label="Garden entry navigation"
        className="pt-8 border-t border-zinc-800/80 grid grid-cols-1 sm:grid-cols-2 gap-4"
      >
        {olderEntry ? (
          <Link
            href={`/garden/${olderEntry.slug}`}
            className="group p-4 rounded-lg border border-zinc-800 bg-[#111113] hover:border-zinc-700 transition-colors space-y-1"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-zinc-500">
              <ArrowLeft className="w-3 h-3" />
              <span>Previous Entry</span>
            </div>
            <div className="text-xs sm:text-sm font-medium text-zinc-200 group-hover:text-emerald-400 transition-colors truncate">
              {olderEntry.title}
            </div>
          </Link>
        ) : (
          <div />
        )}

        {newerEntry ? (
          <Link
            href={`/garden/${newerEntry.slug}`}
            className="group p-4 rounded-lg border border-zinc-800 bg-[#111113] hover:border-zinc-700 transition-colors space-y-1 sm:text-right"
          >
            <div className="flex items-center sm:justify-end gap-1.5 text-[11px] font-mono text-zinc-500">
              <span>Next Entry</span>
              <ArrowRight className="w-3 h-3" />
            </div>
            <div className="text-xs sm:text-sm font-medium text-zinc-200 group-hover:text-emerald-400 transition-colors truncate">
              {newerEntry.title}
            </div>
          </Link>
        ) : (
          <div />
        )}
      </nav>
    </article>
  );
}

