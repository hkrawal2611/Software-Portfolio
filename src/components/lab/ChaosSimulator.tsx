"use client";

import { useMemo, useState } from "react";
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  Position,
  MarkerType,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Activity, AlertTriangle, RotateCcw, Server, ShieldAlert, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

type NodeId =
  | "edge"
  | "gateway"
  | "redis"
  | "queue"
  | "workers"
  | "primary-db"
  | "replica-db";

type NodeHealth = "healthy" | "scaled" | "degraded" | "offline" | "promoted";

interface ChaosState {
  spike: boolean;
  killRedis: boolean;
  severPrimary: boolean;
}

interface ArchNodeData extends Record<string, unknown> {
  nodeId: NodeId;
  label: string;
  role: string;
  health: NodeHealth;
  metricLabel: string;
  metricValue: string;
  badge?: string;
  selected: boolean;
}

type ArchFlowNode = Node<ArchNodeData, "archNode">;

interface NodeStaticSpec {
  id: NodeId;
  label: string;
  role: string;
  position: { x: number; y: number };
  baseConfig: Array<{ key: string; value: string }>;
}

const NODE_SPECS: Record<NodeId, NodeStaticSpec> = {
  edge: {
    id: "edge",
    label: "Edge / CDN",
    role: "TLS Termination, WAF & Geo-Routing",
    position: { x: 20, y: 170 },
    baseConfig: [
      { key: "anycast_pops", value: "310 edge locations" },
      { key: "tls_version", value: "TLS 1.3 (0-RTT)" },
      { key: "ddos_shield", value: "L7 Token Bucket" },
    ],
  },
  gateway: {
    id: "gateway",
    label: "API Gateway",
    role: "Auth, Rate Limiting & Request Multiplexer",
    position: { x: 245, y: 170 },
    baseConfig: [
      { key: "runtime", value: "Envoy / FastAPI" },
      { key: "rate_limit", value: "2,500 req/s / IP" },
      { key: "circuit_breaker", value: "50% err threshold" },
    ],
  },
  redis: {
    id: "redis",
    label: "Redis Cache",
    role: "Hot-Key Read-Through & Session Store",
    position: { x: 490, y: 40 },
    baseConfig: [
      { key: "eviction", value: "allkeys-lru" },
      { key: "maxmemory", value: "16 GB cluster" },
      { key: "ttl_default", value: "300s + jitter" },
    ],
  },
  queue: {
    id: "queue",
    label: "Async Queue",
    role: "Durable Event Buffer & Dead-Letter Replay",
    position: { x: 490, y: 300 },
    baseConfig: [
      { key: "broker", value: "Kafka / Redis Streams" },
      { key: "retention", value: "72h WAL segment" },
      { key: "dlq_policy", value: "exp backoff (max 5)" },
    ],
  },
  workers: {
    id: "workers",
    label: "Worker Pool",
    role: "Stateless Async Consumers & Batch Writers",
    position: { x: 735, y: 300 },
    baseConfig: [
      { key: "autoscaler", value: "KEDA queue-depth" },
      { key: "concurrency", value: "16 coroutines/pod" },
      { key: "batch_flush", value: "500 rows / 200ms" },
    ],
  },
  "primary-db": {
    id: "primary-db",
    label: "Primary DB",
    role: "Authoritative ACID Write/Read Ledger",
    position: { x: 980, y: 170 },
    baseConfig: [
      { key: "engine", value: "PostgreSQL 16" },
      { key: "pooler", value: "PgBouncer (txn)" },
      { key: "stmt_timeout", value: "5,000 ms" },
    ],
  },
  "replica-db": {
    id: "replica-db",
    label: "Read Replica",
    role: "Async Streaming Read Target & Standby",
    position: { x: 1220, y: 170 },
    baseConfig: [
      { key: "wal_mode", value: "Streaming Async" },
      { key: "repl_lag_max", value: "< 40 ms normal" },
      { key: "failover", value: "Patroni / Raft" },
    ],
  },
};

function getHealthBadgeClasses(health: NodeHealth): string {
  if (health === "offline") return "border-[#EF4444]/60 bg-red-950/30 text-red-400";
  if (health === "degraded") return "border-amber-700/60 bg-amber-950/30 text-amber-400";
  if (health === "promoted") return "border-emerald-700/60 bg-emerald-950/40 text-emerald-300";
  if (health === "scaled") return "border-emerald-800/60 bg-emerald-950/30 text-emerald-400";
  return "border-zinc-800 bg-zinc-900 text-emerald-400";
}

function getNodeBorderClasses(health: NodeHealth, selected: boolean): string {
  if (health === "offline") {
    return selected
      ? "border-[#EF4444] ring-1 ring-[#EF4444]"
      : "border-[#EF4444]/80";
  }
  if (health === "degraded") {
    return selected
      ? "border-amber-500 ring-1 ring-amber-500/80"
      : "border-amber-700/80";
  }
  if (health === "promoted" || health === "scaled") {
    return selected
      ? "border-emerald-400 ring-1 ring-emerald-400/80"
      : "border-emerald-700/80";
  }
  return selected
    ? "border-zinc-300 ring-1 ring-zinc-300/60"
    : "border-[#27272A] hover:border-[#3F3F46]";
}

function ArchNode({ data }: NodeProps<ArchFlowNode>) {
  const healthLabel =
    data.health === "offline"
      ? "OFFLINE"
      : data.health === "degraded"
        ? "DEGRADED"
        : data.health === "promoted"
          ? "PROMOTED"
          : data.health === "scaled"
            ? "SCALED"
            : "HEALTHY";

  const dotColor =
    data.health === "offline"
      ? "bg-[#EF4444]"
      : data.health === "degraded"
        ? "bg-amber-400"
        : "bg-emerald-500";

  return (
    <div
      className={cn(
        "w-[186px] rounded-lg border bg-[#111113] p-3 text-left transition-colors",
        getNodeBorderClasses(data.health, data.selected)
      )}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!w-2 !h-2 !bg-zinc-600 !border-[#09090B]"
      />

      <div className="flex items-center justify-between gap-1.5 mb-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dotColor)} />
          <span className="text-xs font-medium text-zinc-100 truncate">{data.label}</span>
        </div>
        <span
          className={cn(
            "shrink-0 px-1.5 py-0.5 rounded border font-mono text-[9px] tracking-wide",
            getHealthBadgeClasses(data.health)
          )}
        >
          {healthLabel}
        </span>
      </div>

      <div className="flex items-center justify-between pt-1.5 border-t border-zinc-800/80 font-mono text-[10px]">
        <span className="text-zinc-500">{data.metricLabel}</span>
        <span className="tabular-nums text-zinc-200">{data.metricValue}</span>
      </div>

      {data.badge && (
        <div className="mt-1.5 px-1.5 py-0.5 rounded bg-zinc-950/80 border border-zinc-800/80 font-mono text-[9px] text-zinc-400 truncate">
          {data.badge}
        </div>
      )}

      <Handle
        type="source"
        position={Position.Right}
        className="!w-2 !h-2 !bg-zinc-600 !border-[#09090B]"
      />
    </div>
  );
}

const NODE_TYPES = {
  archNode: ArchNode,
};

function deriveNodeView(
  id: NodeId,
  chaos: ChaosState
): {
  label: string;
  health: NodeHealth;
  metricLabel: string;
  metricValue: string;
  badge?: string;
  mitigation: string;
} {
  const { spike, killRedis, severPrimary } = chaos;

  switch (id) {
    case "edge":
      return {
        label: NODE_SPECS.edge.label,
        health: spike ? "scaled" : "healthy",
        metricLabel: "ingress",
        metricValue: spike ? "12.4k rps" : "1.2k rps",
        badge: spike ? "WAF Shedding Bots" : "Cache Static 98%",
        mitigation: spike
          ? "Absorbing 10x traffic surge at edge POPs; serving stale-while-revalidate assets and shedding unauthenticated burst floods."
          : "Terminating TLS 1.3 at edge and forwarding authenticated API traffic to the gateway.",
      };
    case "gateway":
      return {
        label: NODE_SPECS.gateway.label,
        health: severPrimary || killRedis ? "degraded" : spike ? "scaled" : "healthy",
        metricLabel: "rate_limit",
        metricValue: spike ? "ACTIVE" : "nominal",
        badge: severPrimary
          ? "Writes -> Queue Buffer"
          : killRedis
            ? "Bypass Cache -> DB"
            : spike
              ? "Token Bucket Active"
              : "p95: 18ms",
        mitigation: severPrimary
          ? "Circuit breaker opened on Primary DB writes; reads fail over to Promoted Replica while mutations buffer durably in Async Queue."
          : killRedis
            ? "Detected Redis timeout; tripping read-through circuit breaker and falling back directly to PostgreSQL pool."
            : spike
              ? "Token-bucket rate limiter actively throttling non-priority burst clients to protect downstream connection pools."
              : "Routing read-heavy requests to Redis and enqueueing asynchronous mutations.",
      };
    case "redis":
      return {
        label: NODE_SPECS.redis.label,
        health: killRedis ? "offline" : spike ? "scaled" : "healthy",
        metricLabel: "hit_ratio",
        metricValue: killRedis ? "0%" : spike ? "91%" : "94%",
        badge: killRedis ? "CONNECTION REFUSED" : spike ? "11.2k ops/sec" : "0.6ms p95",
        mitigation: killRedis
          ? "Node offline. Gateway bypassed cache layer via circuit breaker; read traffic routed directly to database tier until sentinel recovery."
          : spike
            ? "Serving 91% of read bursts from hot-key memory cluster with TTL jitter preventing stampedes."
            : "Absorbing 94% of hot read lookups with sub-millisecond in-memory latency.",
      };
    case "queue":
      return {
        label: NODE_SPECS.queue.label,
        health: severPrimary || spike ? "scaled" : "healthy",
        metricLabel: "depth",
        metricValue: severPrimary ? "4,820 msg" : spike ? "1,420 msg" : "12 msg",
        badge: severPrimary
          ? "Buffering Writes Safely"
          : spike
            ? "Backpressure Active"
            : "lag < 40ms",
        mitigation: severPrimary
          ? "Holding incoming write events safely in durable WAL segments while Primary DB is severed, preventing data loss."
          : spike
            ? "Buffering 10x write surge smoothly; KEDA triggers horizontal worker scaling based on partition lag."
            : "Maintaining near-zero consumer lag across partitioned topics.",
      };
    case "workers":
      return {
        label: NODE_SPECS.workers.label,
        health: severPrimary ? "degraded" : spike ? "scaled" : "healthy",
        metricLabel: "replicas",
        metricValue: spike ? "8 pods" : "2 pods",
        badge: severPrimary
          ? "Paused Write Flush"
          : spike
            ? "Scaled 2 -> 8 replicas"
            : "idle headroom 72%",
        mitigation: severPrimary
          ? "Pausing PostgreSQL write flushes with exponential backoff until Primary DB or promoted writer accepts transactions."
          : spike
            ? "Auto-scaled from 2 to 8 replicas; batching 500-row micro-batches to minimize DB transaction overhead."
            : "Draining queue messages continuously into batched PostgreSQL inserts.",
      };
    case "primary-db":
      return {
        label: NODE_SPECS["primary-db"].label,
        health: severPrimary ? "offline" : killRedis || spike ? "degraded" : "healthy",
        metricLabel: "pool_util",
        metricValue: severPrimary ? "0% (DOWN)" : killRedis && spike ? "94%" : killRedis ? "68%" : spike ? "54%" : "22%",
        badge: severPrimary
          ? "UNREACHABLE / SEVERED"
          : killRedis
            ? "Absorbing Cache Misses"
            : "PgBouncer Healthy",
        mitigation: severPrimary
          ? "Primary host severed. Patroni lease expired; Read Replica promoted to serve read/write traffic while queue buffers in-flight mutations."
          : killRedis
            ? "Absorbing full uncached read load; PgBouncer transaction pooling + 5s statement_timeout prevent connection exhaustion."
            : "Handling authoritative ACID writes with streaming replication to standby replica.",
      };
    case "replica-db":
      return {
        label: severPrimary ? "Primary (Promoted)" : NODE_SPECS["replica-db"].label,
        health: severPrimary ? "promoted" : killRedis || spike ? "scaled" : "healthy",
        metricLabel: severPrimary ? "role" : "repl_lag",
        metricValue: severPrimary ? "WRITER" : spike ? "65ms" : "18ms",
        badge: severPrimary
          ? "Failover Active"
          : killRedis
            ? "Serving Fallback Reads"
            : "Hot Standby Ready",
        mitigation: severPrimary
          ? "Promoted via Raft consensus after Primary lease timeout. Serving live reads and accepting queued write replay."
          : killRedis
            ? "Offloading read-only analytical and fallback lookups to protect Primary write throughput."
            : "Replicating WAL stream continuously with <20ms lag, ready for automatic failover.",
      };
  }
}

function computeTelemetry(chaos: ChaosState) {
  const rps = chaos.spike ? "12,400" : "1,240";

  let p95 = 24;
  if (chaos.spike) p95 += 38;
  if (chaos.killRedis) p95 += 118;
  if (chaos.severPrimary) p95 += 64;

  const cacheHit = chaos.killRedis ? "0%" : chaos.spike ? "91%" : "94%";

  let errRate = 0.01;
  if (chaos.spike && chaos.killRedis) errRate += 1.4;
  else if (chaos.killRedis) errRate += 0.25;
  if (chaos.severPrimary) errRate += 0.45;
  if (chaos.spike && !chaos.killRedis && !chaos.severPrimary) errRate += 0.04;

  return {
    rps,
    p95: `${p95} ms`,
    cacheHit,
    errRate: `${errRate.toFixed(2)}%`,
  };
}

export function ChaosSimulator() {
  const [chaos, setChaos] = useState<ChaosState>({
    spike: false,
    killRedis: false,
    severPrimary: false,
  });
  const [selectedNodeId, setSelectedNodeId] = useState<NodeId>("gateway");

  const telemetry = useMemo(() => computeTelemetry(chaos), [chaos]);

  const nodes: ArchFlowNode[] = useMemo(() => {
    return (Object.keys(NODE_SPECS) as NodeId[]).map((id) => {
      const spec = NODE_SPECS[id];
      const view = deriveNodeView(id, chaos);
      return {
        id,
        type: "archNode",
        position: spec.position,
        draggable: false,
        selectable: true,
        data: {
          nodeId: id,
          label: view.label,
          role: spec.role,
          health: view.health,
          metricLabel: view.metricLabel,
          metricValue: view.metricValue,
          badge: view.badge,
          selected: selectedNodeId === id,
        },
      };
    });
  }, [chaos, selectedNodeId]);

  const edges: Edge[] = useMemo(() => {
    const { spike, killRedis, severPrimary } = chaos;
    const activeEmerald = "#10B981";
    const amberFailover = "#F59E0B";
    const redDead = "#EF4444";
    const mutedZinc = "#3F3F46";

    const list: Edge[] = [
      {
        id: "e-edge-gateway",
        source: "edge",
        target: "gateway",
        animated: true,
        style: {
          stroke: activeEmerald,
          strokeWidth: spike ? 2.5 : 1.5,
        },
        markerEnd: { type: MarkerType.ArrowClosed, color: activeEmerald },
      },
      {
        id: "e-gateway-redis",
        source: "gateway",
        target: "redis",
        animated: !killRedis,
        label: killRedis ? "TIMEOUT" : spike ? "11k ops/s" : "cache hit",
        labelStyle: { fill: killRedis ? redDead : "#71717A", fontSize: 10, fontFamily: "var(--font-geist-mono)" },
        labelBgStyle: { fill: "#09090B", fillOpacity: 0.9 },
        style: {
          stroke: killRedis ? redDead : activeEmerald,
          strokeWidth: killRedis ? 1.5 : spike ? 2.2 : 1.5,
          strokeDasharray: killRedis ? "5 5" : undefined,
        },
        markerEnd: { type: MarkerType.ArrowClosed, color: killRedis ? redDead : activeEmerald },
      },
      {
        id: "e-gateway-queue",
        source: "gateway",
        target: "queue",
        animated: true,
        label: severPrimary ? "write buffer" : spike ? "burst" : undefined,
        labelStyle: { fill: severPrimary ? amberFailover : "#71717A", fontSize: 10, fontFamily: "var(--font-geist-mono)" },
        labelBgStyle: { fill: "#09090B", fillOpacity: 0.9 },
        style: {
          stroke: severPrimary ? amberFailover : activeEmerald,
          strokeWidth: spike || severPrimary ? 2.2 : 1.5,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: severPrimary ? amberFailover : activeEmerald,
        },
      },
      {
        id: "e-queue-workers",
        source: "queue",
        target: "workers",
        animated: !severPrimary,
        label: spike ? "8x scale" : undefined,
        labelStyle: { fill: activeEmerald, fontSize: 10, fontFamily: "var(--font-geist-mono)" },
        labelBgStyle: { fill: "#09090B", fillOpacity: 0.9 },
        style: {
          stroke: severPrimary ? mutedZinc : activeEmerald,
          strokeWidth: spike ? 2.5 : 1.5,
          strokeDasharray: severPrimary ? "4 4" : undefined,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: severPrimary ? mutedZinc : activeEmerald,
        },
      },
      {
        id: "e-gateway-primary",
        source: "gateway",
        target: "primary-db",
        animated: !severPrimary && (killRedis || spike),
        label: severPrimary ? "SEVERED" : killRedis ? "fallback read" : "cache miss",
        labelStyle: {
          fill: severPrimary ? redDead : killRedis ? amberFailover : "#71717A",
          fontSize: 10,
          fontFamily: "var(--font-geist-mono)",
        },
        labelBgStyle: { fill: "#09090B", fillOpacity: 0.9 },
        style: {
          stroke: severPrimary ? redDead : killRedis ? amberFailover : mutedZinc,
          strokeWidth: severPrimary ? 1.5 : killRedis ? 2.2 : 1.2,
          strokeDasharray: severPrimary ? "5 5" : undefined,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: severPrimary ? redDead : killRedis ? amberFailover : mutedZinc,
        },
      },
      {
        id: "e-workers-primary",
        source: "workers",
        target: "primary-db",
        animated: !severPrimary,
        style: {
          stroke: severPrimary ? redDead : activeEmerald,
          strokeWidth: spike && !severPrimary ? 2.2 : 1.5,
          strokeDasharray: severPrimary ? "5 5" : undefined,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: severPrimary ? redDead : activeEmerald,
        },
      },
      {
        id: "e-primary-replica",
        source: "primary-db",
        target: "replica-db",
        animated: !severPrimary,
        label: severPrimary ? "LINK LOST" : "WAL stream",
        labelStyle: {
          fill: severPrimary ? redDead : "#71717A",
          fontSize: 10,
          fontFamily: "var(--font-geist-mono)",
        },
        labelBgStyle: { fill: "#09090B", fillOpacity: 0.9 },
        style: {
          stroke: severPrimary ? redDead : "#52525B",
          strokeWidth: 1.5,
          strokeDasharray: severPrimary ? "4 4" : "3 3",
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: severPrimary ? redDead : "#52525B",
        },
      },
    ];

    if (severPrimary) {
      list.push({
        id: "e-gateway-replica-failover",
        source: "gateway",
        target: "replica-db",
        animated: true,
        label: "FAILOVER ROUTE",
        labelStyle: { fill: amberFailover, fontSize: 10, fontFamily: "var(--font-geist-mono)" },
        labelBgStyle: { fill: "#09090B", fillOpacity: 0.9 },
        style: {
          stroke: amberFailover,
          strokeWidth: 2.2,
        },
        markerEnd: { type: MarkerType.ArrowClosed, color: amberFailover },
      });
    }

    return list;
  }, [chaos]);

  const selectedSpec = NODE_SPECS[selectedNodeId];
  const selectedView = deriveNodeView(selectedNodeId, chaos);

  const toggleFault = (key: keyof ChaosState) => {
    setChaos((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const resetAll = () => {
    setChaos({ spike: false, killRedis: false, severPrimary: false });
  };

  const hasAnyFault = chaos.spike || chaos.killRedis || chaos.severPrimary;

  return (
    <div className="space-y-4">
      {/* Chaos Controls Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-[#111113] p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toggleFault("spike")}
            className={cn(
              "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border font-mono text-xs transition-colors",
              chaos.spike
                ? "border-emerald-700/70 bg-emerald-950/40 text-emerald-300"
                : "border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
            )}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>10x Traffic Spike</span>
          </button>

          <button
            type="button"
            onClick={() => toggleFault("killRedis")}
            className={cn(
              "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border font-mono text-xs transition-colors",
              chaos.killRedis
                ? "border-[#EF4444]/70 bg-red-950/30 text-red-400"
                : "border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
            )}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Kill Redis Cache</span>
          </button>

          <button
            type="button"
            onClick={() => toggleFault("severPrimary")}
            className={cn(
              "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border font-mono text-xs transition-colors",
              chaos.severPrimary
                ? "border-[#EF4444]/70 bg-red-950/30 text-red-400"
                : "border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
            )}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Sever Primary DB</span>
          </button>
        </div>

        <button
          type="button"
          onClick={resetAll}
          disabled={!hasAnyFault}
          className={cn(
            "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border font-mono text-xs transition-colors self-start md:self-auto",
            hasAnyFault
              ? "border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-zinc-500"
              : "border-zinc-800/60 bg-zinc-950/40 text-zinc-600 cursor-not-allowed"
          )}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>

      {/* Live Telemetry Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Throughput RPS", value: telemetry.rps },
          { label: "P95 Latency", value: telemetry.p95 },
          { label: "Cache Hit %", value: telemetry.cacheHit },
          { label: "Error Rate %", value: telemetry.errRate },
        ].map((metric) => (
          <div
            key={metric.label}
            className="rounded-lg border border-zinc-800 bg-[#111113] p-3.5 space-y-1"
          >
            <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
              {metric.label}
            </div>
            <div className="text-lg font-mono font-semibold tabular-nums text-zinc-100">
              {metric.value}
            </div>
          </div>
        ))}
      </div>

      {/* Interactive React Flow Canvas */}
      <div className="h-[480px] w-full rounded-lg border border-zinc-800 bg-[#09090B] overflow-hidden">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={NODE_TYPES}
          onNodeClick={(_event, node) => {
            setSelectedNodeId(node.data.nodeId);
          }}
          fitView
          fitViewOptions={{ padding: 0.16 }}
          minZoom={0.45}
          maxZoom={1.5}
          nodesConnectable={false}
          elementsSelectable
        >
          <Background variant={BackgroundVariant.Dots} gap={18} size={1} color="#27272A" />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      {/* Node Inspector Card */}
      <div className="rounded-lg border border-zinc-800 bg-[#111113] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800/80 pb-3">
          <div className="flex items-center gap-2.5">
            <Server className="w-4 h-4 text-emerald-500" />
            <div>
              <h3 className="text-sm font-medium text-zinc-100">{selectedView.label}</h3>
              <p className="text-xs text-zinc-400">{selectedSpec.role}</p>
            </div>
          </div>

          <span
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded border font-mono text-[11px] uppercase self-start sm:self-auto",
              getHealthBadgeClasses(selectedView.health)
            )}
          >
            <Activity className="w-3 h-3" />
            {selectedView.health}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
              Active Failover &amp; Mitigation Behavior
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">{selectedView.mitigation}</p>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
              Production Configuration
            </div>
            <div className="rounded border border-zinc-800/80 bg-zinc-950/60 divide-y divide-zinc-800/60">
              {selectedSpec.baseConfig.map((cfg) => (
                <div
                  key={cfg.key}
                  className="flex items-center justify-between px-3 py-1.5 text-xs font-mono"
                >
                  <span className="text-zinc-500">{cfg.key}</span>
                  <span className="text-zinc-200 tabular-nums">{cfg.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
