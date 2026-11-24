import type { Metadata } from "next";
import { FlaskConical } from "lucide-react";
import { LabWorkspace } from "@/components/lab/LabWorkspace";

export const metadata: Metadata = {
  title: "Lab — Harsh Raval",
  description:
    "Interactive failure-injection architecture simulator and in-browser DuckDB-Wasm SQL query tuner.",
};

export default async function LabPage() {
  "use cache";

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      {/* Header */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-mono text-zinc-500">
          <FlaskConical className="w-3.5 h-3.5 text-emerald-500" />
          <span>/lab</span>
          <span className="text-zinc-700">&bull;</span>
          <span className="inline-flex items-center gap-1.5 text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Client Sandboxes
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-50">
          Engineering Lab
        </h1>
        <p className="text-sm text-zinc-400 max-w-2xl leading-relaxed">
          Interactive system fault-injection topology and zero-backend DuckDB WebAssembly query
          optimizer running locally in your browser.
        </p>
      </div>

      {/* Divider */}
      <div className="border-t border-zinc-800/80" />

      {/* Lab Workspace */}
      <LabWorkspace />
    </div>
  );
}
