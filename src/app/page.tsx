import Link from "next/link";
import { ArrowUpRight, Terminal } from "lucide-react";

interface SectionCard {
  title: string;
  href: string;
  description: string;
  tag: string;
}

const quickRoutes: SectionCard[] = [
  {
    title: "Activity",
    href: "/activity",
    description: "Engineering changelog, automated telemetry, and commit activity stream.",
    tag: "/activity",
  },
  {
    title: "Digital Garden",
    href: "/garden",
    description: "Living technical essays, distributed systems notes, and architectural patterns.",
    tag: "/garden",
  },
  {
    title: "Lab",
    href: "/lab",
    description: "Interactive experiments, micro-benchmarks, and experimental UI prototypes.",
    tag: "/lab",
  },
  {
    title: "Now",
    href: "/now",
    description: "Current focus, production priorities, active deep-dives, and reading list.",
    tag: "/now",
  },
  {
    title: "Uses",
    href: "/uses",
    description: "Curated development environment, server architecture, hardware, and toolchain.",
    tag: "/uses",
  },
];

export default function HomePage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
      {/* System Status Badge */}
      <div className="inline-flex items-center gap-2.5 px-3 py-1 rounded-full border border-zinc-800 bg-[#111113] text-xs font-mono text-zinc-400 mb-8">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
        </span>
        <span className="tabular-nums text-zinc-300">System online</span>
        <span className="text-zinc-600">&bull;</span>
        <span className="text-zinc-500">Phase 0 shell</span>
      </div>

      {/* Hero Header */}
      <div className="space-y-4 mb-16">
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-50">
          Harsh Raval
        </h1>
        <p className="text-base sm:text-lg text-zinc-400 max-w-2xl leading-relaxed">
          Software developer focused on systems architecture, distributed backends, and high-craft
          user interfaces. Self-hosted and engineered for longevity.
        </p>
        <div className="flex items-center gap-2 pt-2 text-xs font-mono text-zinc-500">
          <Terminal className="w-3.5 h-3.5 text-emerald-500" />
          <span>Next.js App Router &bull; TypeScript &bull; Standalone Docker</span>
        </div>
      </div>

      {/* Crisp 1px Divider */}
      <div className="border-t border-zinc-800/80 mb-12" />

      {/* Quick Routes Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-mono uppercase tracking-wider text-zinc-500">
            System Modules
          </h2>
          <span className="text-xs font-mono text-zinc-600 tabular-nums">05 routes</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {quickRoutes.map((route) => (
            <Link
              key={route.href}
              href={route.href}
              className="group p-5 rounded-lg border border-zinc-800 bg-[#111113] hover:border-zinc-700 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-xs text-zinc-500 group-hover:text-emerald-400 transition-colors">
                    {route.tag}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-zinc-200 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
                <h3 className="text-sm font-medium text-zinc-200 group-hover:text-zinc-50 transition-colors mb-1.5">
                  {route.title}
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {route.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
