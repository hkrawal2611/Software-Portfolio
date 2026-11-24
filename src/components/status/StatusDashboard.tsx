"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Server, CheckCircle2, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { HealthResponse } from "@/types/health";

type ProbeState = "loading" | "operational" | "degraded";

function formatUptime(totalSeconds: number): string {
  if (totalSeconds < 60) return `${totalSeconds}s`;
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m ${secs}s`;
  return `${minutes}m ${secs}s`;
}

export function StatusDashboard() {
  const [probeState, setProbeState] = useState<ProbeState>("loading");
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const probeHealth = useCallback(async (signal?: AbortSignal) => {
    const start = performance.now();
    const res = await fetch("/api/health", {
      cache: "no-store",
      signal,
    });
    const elapsed = performance.now() - start;

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const data = (await res.json()) as HealthResponse;
    return { data, elapsed };
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    probeHealth(controller.signal)
      .then(({ data, elapsed }) => {
        setHealth(data);
        setLatencyMs(elapsed);
        setProbeState(data.status === "operational" ? "operational" : "degraded");
        setErrorText(null);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setProbeState("degraded");
        setErrorText(err instanceof Error ? err.message : "Health probe failed");
      });

    return () => controller.abort();
  }, [probeHealth]);

  const handleRecheck = async () => {
    setIsChecking(true);
    try {
      const { data, elapsed } = await probeHealth();
      setHealth(data);
      setLatencyMs(elapsed);
      setProbeState(data.status === "operational" ? "operational" : "degraded");
      setErrorText(null);
    } catch (err: unknown) {
      setProbeState("degraded");
      setErrorText(err instanceof Error ? err.message : "Health probe failed");
    } finally {
      setIsChecking(false);
    }
  };

  const isHealthy = probeState === "operational";
  const isDegraded = probeState === "degraded";

  const activityAvailable =
    health !== null && health.activitySync.generatedAt !== "unavailable";

  const services = [
    {
      name: "Web App (Next.js Standalone)",
      endpoint: "/",
      status: isDegraded ? "DEGRADED" : "OPERATIONAL",
      detail: health
        ? `v${health.build.version} (${health.build.commitSha.slice(0, 7)})`
        : "Checking runtime...",
      healthy: !isDegraded,
    },
    {
      name: "Health Endpoint (/api/health)",
      endpoint: "/api/health",
      status: isDegraded ? "UNREACHABLE" : probeState === "loading" ? "PROBING" : "OPERATIONAL",
      detail:
        latencyMs !== null
          ? `HTTP 200 · ${latencyMs.toFixed(1)} ms round-trip`
          : errorText ?? "Measuring latency...",
      healthy: isHealthy,
    },
    {
      name: "Activity Pipeline (JSON)",
      endpoint: "/public/data/activity.json",
      status: health === null ? "CHECKING" : activityAvailable ? "SYNCED" : "DEGRADED",
      detail:
        health === null
          ? "Reading dataset metadata..."
          : activityAvailable
            ? `${health.activitySync.activeDays} active days · ${health.activitySync.generatedAt.slice(0, 10)}`
            : "Dataset unavailable",
      healthy: health !== null && activityAvailable,
    },
    {
      name: "In-Browser Compute (DuckDB-Wasm)",
      endpoint: "/lab",
      status: "CLIENT_READY",
      detail: "Lazy-loaded WebAssembly worker (0 server footprint)",
      healthy: true,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Operational Banner */}
      <div
        className={cn(
          "rounded-lg border bg-[#111113] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4",
          isDegraded ? "border-[#EF4444]/60" : "border-zinc-800"
        )}
      >
        <div className="flex items-center gap-3">
          {isDegraded ? (
            <AlertTriangle className="w-5 h-5 text-[#EF4444] shrink-0" />
          ) : (
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
            </span>
          )}

          <div>
            <h2 className="text-sm sm:text-base font-medium text-zinc-100">
              {probeState === "loading"
                ? "Probing Infrastructure..."
                : isHealthy
                  ? "All Systems Operational"
                  : "System Degraded"}
            </h2>
            <p className="text-xs font-mono tabular-nums text-zinc-500">
              {errorText
                ? `Probe error: ${errorText}`
                : health
                  ? `Snapshot ${health.timestamp} · API RTT ${latencyMs !== null ? `${latencyMs.toFixed(1)} ms` : "—"}`
                  : "Measuring /api/health endpoint latency..."}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleRecheck()}
          disabled={isChecking || probeState === "loading"}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md border border-zinc-800 bg-zinc-950/70 hover:border-zinc-700 hover:text-zinc-100 text-xs font-mono text-zinc-300 transition-colors disabled:opacity-50 self-start sm:self-auto"
        >
          <RefreshCw className={cn("w-3.5 h-3.5", isChecking ? "animate-spin" : "")} />
          <span>{isChecking ? "Checking..." : "Re-check"}</span>
        </button>
      </div>

      {/* 4-Card Monospace Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-lg border border-zinc-800 bg-[#111113] p-4 space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
            Container Uptime
          </div>
          <div className="text-xl font-mono font-semibold tabular-nums text-zinc-100">
            {health ? formatUptime(health.uptimeSeconds) : "—"}
          </div>
          <div className="text-[11px] font-mono tabular-nums text-zinc-500">
            {health ? `${health.uptimeSeconds}s process uptime` : "Awaiting probe"}
          </div>
        </div>

        <div className="rounded-lg border border-zinc-800 bg-[#111113] p-4 space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
            Memory Footprint
          </div>
          <div className="text-xl font-mono font-semibold tabular-nums text-zinc-100">
            {health ? `${health.memory.rssMb} MB` : "—"}
          </div>
          <div className="text-[11px] font-mono tabular-nums text-zinc-500">
            {health
              ? `Heap ${health.memory.heapUsedMb} / ${health.memory.heapTotalMb} MB`
              : "Awaiting probe"}
          </div>
        </div>

        <div className="rounded-lg border border-zinc-800 bg-[#111113] p-4 space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
            Node Runtime
          </div>
          <div className="text-xl font-mono font-semibold tabular-nums text-zinc-100">
            {health ? health.runtime.nodeVersion : "—"}
          </div>
          <div className="text-[11px] font-mono text-zinc-500">
            {health ? `${health.runtime.platform} · ${health.runtime.arch}` : "Awaiting probe"}
          </div>
        </div>

        <div className="rounded-lg border border-zinc-800 bg-[#111113] p-4 space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
            Activity Feed Sync
          </div>
          <div className="text-xl font-mono font-semibold tabular-nums text-emerald-400">
            {health
              ? health.activitySync.activeDays === "unavailable"
                ? "unavailable"
                : `${health.activitySync.activeDays} days`
              : "—"}
          </div>
          <div className="text-[11px] font-mono tabular-nums text-zinc-500 truncate">
            {health ? health.activitySync.generatedAt : "Awaiting probe"}
          </div>
        </div>
      </div>

      {/* Service Registry Table */}
      <div className="rounded-lg border border-zinc-800 bg-[#111113] overflow-hidden">
        <div className="px-5 py-3 border-b border-zinc-800/80 flex items-center justify-between text-xs font-mono text-zinc-400">
          <div className="flex items-center gap-2">
            <Server className="w-3.5 h-3.5 text-emerald-500" />
            <span>Service Registry</span>
          </div>
          <span className="text-zinc-500 tabular-nums">04 subsystems</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-800/80 bg-zinc-950/50 font-mono text-[11px] text-zinc-500">
                <th className="px-5 py-2.5 font-medium">Component</th>
                <th className="px-5 py-2.5 font-medium">Target</th>
                <th className="px-5 py-2.5 font-medium">Telemetry Detail</th>
                <th className="px-5 py-2.5 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {services.map((svc) => (
                <tr key={svc.name} className="hover:bg-zinc-900/30 transition-colors">
                  <td className="px-5 py-3 font-medium text-zinc-200 whitespace-nowrap">
                    {svc.name}
                  </td>
                  <td className="px-5 py-3 font-mono text-zinc-500 whitespace-nowrap">
                    {svc.endpoint}
                  </td>
                  <td className="px-5 py-3 font-mono text-zinc-400 tabular-nums whitespace-nowrap">
                    {svc.detail}
                  </td>
                  <td className="px-5 py-3 text-right whitespace-nowrap">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 px-2 py-0.5 rounded border font-mono text-[10px]",
                        svc.healthy
                          ? "border-emerald-900/50 bg-emerald-950/30 text-emerald-400"
                          : "border-[#EF4444]/50 bg-red-950/20 text-red-400"
                      )}
                    >
                      {svc.healthy && <CheckCircle2 className="w-3 h-3" />}
                      {svc.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

