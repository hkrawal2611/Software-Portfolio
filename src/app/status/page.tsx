import type { Metadata } from "next";
import { Server } from "lucide-react";
import { StatusDashboard } from "@/components/status/StatusDashboard";

export const metadata: Metadata = {
  title: "Status — Harsh Raval",
  description:
    "Live runtime health diagnostics, memory telemetry, and service registry for self-hosted infrastructure.",
};

export default async function StatusPage() {
  "use cache";

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      {/* Header */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-mono text-zinc-500">
          <Server className="w-3.5 h-3.5 text-emerald-500" />
          <span>/status</span>
          <span className="text-zinc-700">&bull;</span>
          <span>Live Infrastructure Diagnostics</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-50">
          System Status
        </h1>
        <p className="text-sm text-zinc-400 max-w-2xl leading-relaxed">
          Real-time runtime metrics probed directly from the standalone Node.js container and local
          data sync pipelines.
        </p>
      </div>

      {/* Divider */}
      <div className="border-t border-zinc-800/80" />

      {/* Live Status Dashboard */}
      <StatusDashboard />
    </div>
  );
}

