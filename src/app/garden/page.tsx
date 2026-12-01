import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { BookOpen } from "lucide-react";
import { getAllGardenEntries } from "@/lib/mdx";
import { GardenExplorer } from "@/components/garden/GardenExplorer";

export const metadata: Metadata = {
  title: "Garden — Harsh Raval",
  description: "Digital garden of post-mortems, daily engineering TILs, and architecture notes.",
};

export default async function GardenPage() {
  "use cache";
  cacheTag("garden");
  cacheLife("minutes");

  const entries = await getAllGardenEntries();
  const frontmatters = entries.map((entry) => entry.frontmatter);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      {/* Header */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-mono text-ink-muted">
          <BookOpen className="w-3.5 h-3.5 text-accent" />
          <span>/garden</span>
          <span className="text-hairline-hover">&bull;</span>
          <span className="tabular-nums">{frontmatters.length} entries</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
          Digital Garden
        </h1>
        <p className="text-sm text-ink-secondary max-w-2xl leading-relaxed">
          Engineering post-mortems, concise daily TILs, and living architectural notes captured from
          production systems and debugging sessions.
        </p>
      </div>

      {/* Divider */}
      <div className="border-t border-hairline/80" />

      {/* Interactive Search & Filter Explorer */}
      <GardenExplorer entries={frontmatters} />
    </div>
  );
}
