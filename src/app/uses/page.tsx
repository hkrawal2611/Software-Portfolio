import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { notFound } from "next/navigation";
import { Wrench } from "lucide-react";
import { getPageMdx } from "@/lib/mdx";
import { renderMdx } from "@/lib/renderMdx";

export const metadata: Metadata = {
  title: "Uses — Harsh Raval",
  description: "Workstation hardware, dev toolchain, software stack, and homelab servers.",
};

export default async function UsesPage() {
  "use cache";
  cacheTag("pages", "page-uses");
  cacheLife("minutes");

  const page = await getPageMdx("uses");

  if (!page) {
    notFound();
  }

  const { frontmatter, content } = page;
  const renderedContent = await renderMdx(content);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      {/* Header */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-mono text-ink-muted">
          <Wrench className="w-3.5 h-3.5 text-accent" />
          <span>/uses</span>
          <span className="text-hairline-hover">&bull;</span>
          <span className="tabular-nums">
            Last updated: {frontmatter.lastUpdated || "2026-11"}
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
          {frontmatter.title || "Uses & Toolchain"}
        </h1>
        <p className="text-sm text-ink-secondary max-w-2xl leading-relaxed">
          {frontmatter.summary ||
            "Hardware, software tooling, and server infrastructure relied upon daily."}
        </p>
      </div>

      {/* Divider */}
      <div className="border-t border-hairline/80" />

      {/* Rendered MDX Content */}
      <div className="pt-2">{renderedContent}</div>
    </div>
  );
}
