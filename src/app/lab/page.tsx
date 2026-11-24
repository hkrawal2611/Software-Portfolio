import type { Metadata } from "next";
import { FlaskConical } from "lucide-react";

export const metadata: Metadata = {
  title: "Lab — Harsh Raval",
  description: "Interactive experiments, micro-benchmarks, and experimental UI prototypes.",
};

export default function LabPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      {/* Header */}
      <div className="space-y-3 mb-8">
        <div className="flex items-center gap-2 text-xs font-mono text-zinc-500">
          <FlaskConical className="w-3.5 h-3.5 text-emerald-500" />
          <span>/lab</span>
          <span className="text-zinc-700">&bull;</span>
          <span className="tabular-nums">Phase 0</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-50">
          Experimental Lab
        </h1>
        <p className="text-sm text-zinc-400 max-w-2xl leading-relaxed">
          Interactive sandboxes, micro-benchmarks, algorithm visualizations, and experimental
          interface components.
        </p>
      </div>

      {/* Divider */}
      <div className="border-t border-zinc-800/80 mb-8" />

      {/* Status Note Card */}
      <div className="rounded-lg border border-zinc-800 bg-[#111113] p-6 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono text-zinc-400">LAB_STATUS</span>
          <span className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            STANDBY
          </span>
        </div>
        <p className="text-xs text-zinc-400 leading-relaxed">
          Sandbox container prepared. Upcoming experiments include WebAssembly performance
          testbeds, canvas physics simulations, and bespoke terminal interfaces.
        </p>
      </div>
    </div>
  );
}

