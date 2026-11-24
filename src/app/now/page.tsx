import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Clock } from "lucide-react";
import { getPageMdx } from "@/lib/mdx";
import { renderMdx } from "@/lib/renderMdx";

export const metadata: Metadata = {
  title: "Now — Harsh Raval",
  description: "Current engineering focus, active technical investigations, and reading log.",
};

export default async function NowPage() {
  "use cache";
  const page = await getPageMdx("now");

  if (!page) {
    notFound();
  }

  const { frontmatter, content } = page;
  const renderedContent = await renderMdx(content);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      {/* Header */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-mono text-zinc-500">
          <Clock className="w-3.5 h-3.5 text-emerald-500" />
          <span>/now</span>
          <span className="text-zinc-700">&bull;</span>
          <span className="tabular-nums">
            Last updated: {frontmatter.lastUpdated || "2026-11"}
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-50">
          {frontmatter.title || "Now"}
        </h1>
        <p className="text-sm text-zinc-400 max-w-2xl leading-relaxed">
          {frontmatter.summary ||
            "What I'm currently working on, researching, and thinking about."}
        </p>
      </div>

      {/* Divider */}
      <div className="border-t border-zinc-800/80" />

      {/* Rendered MDX Content */}
      <div className="pt-2">{renderedContent}</div>
    </div>
  );
}
