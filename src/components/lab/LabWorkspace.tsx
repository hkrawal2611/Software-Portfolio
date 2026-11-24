"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Cpu, Database } from "lucide-react";
import { cn } from "@/lib/utils";

const ChaosSimulator = dynamic(
  () => import("./ChaosSimulator").then((mod) => mod.ChaosSimulator),
  {
    ssr: false,
    loading: () => (
      <div className="h-[480px] rounded-lg border border-zinc-800 bg-[#111113] flex items-center justify-center font-mono text-xs text-zinc-500">
        Initializing topology canvas...
      </div>
    ),
  }
);

const SqlTuner = dynamic(
  () => import("./SqlTuner").then((mod) => mod.SqlTuner),
  {
    ssr: false,
    loading: () => (
      <div className="h-[360px] rounded-lg border border-zinc-800 bg-[#111113] flex items-center justify-center font-mono text-xs text-zinc-500">
        Mounting SQL workspace...
      </div>
    ),
  }
);

type LabTab = "chaos" | "sql";

export function LabWorkspace() {
  const [activeTab, setActiveTab] = useState<LabTab>("chaos");

  return (
    <div className="space-y-6">
      {/* Segmented Tab Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          className="inline-flex items-center p-1 rounded-lg border border-zinc-800 bg-[#111113] self-start"
          role="tablist"
          aria-label="Engineering lab sandboxes"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "chaos"}
            onClick={() => setActiveTab("chaos")}
            className={cn(
              "inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-mono rounded-md transition-colors",
              activeTab === "chaos"
                ? "bg-zinc-800 text-zinc-100 font-medium border border-zinc-700/60"
                : "text-zinc-400 hover:text-zinc-200 border border-transparent"
            )}
          >
            <Cpu className="w-3.5 h-3.5 text-emerald-500" />
            <span>Chaos Mode Simulator</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "sql"}
            onClick={() => setActiveTab("sql")}
            className={cn(
              "inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-mono rounded-md transition-colors",
              activeTab === "sql"
                ? "bg-zinc-800 text-zinc-100 font-medium border border-zinc-700/60"
                : "text-zinc-400 hover:text-zinc-200 border border-transparent"
            )}
          >
            <Database className="w-3.5 h-3.5 text-emerald-500" />
            <span>SQL Query Tuner</span>
          </button>
        </div>

        <div className="text-xs font-mono text-zinc-500">
          {activeTab === "chaos"
            ? "Interactive failure-injection topology (@xyflow/react)"
            : "Client-side columnar SQL engine (@duckdb/duckdb-wasm)"}
        </div>
      </div>

      {/* Active Sandbox */}
      {activeTab === "chaos" ? <ChaosSimulator /> : <SqlTuner />}
    </div>
  );
}

