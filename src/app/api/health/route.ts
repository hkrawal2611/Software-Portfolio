import { connection, NextResponse } from "next/server";
import { readActivityJsonRaw } from "@/lib/activity";
import type { HealthResponse } from "@/types/health";

function toRoundedMb(bytes: number): number {
  return Math.round((bytes / (1024 * 1024)) * 10) / 10;
}

export async function GET() {
  await connection();

  const mem = process.memoryUsage();
  let activitySync: HealthResponse["activitySync"] = {
    generatedAt: "unavailable",
    activeDays: "unavailable",
  };

  try {
    const dataset = await readActivityJsonRaw();
    activitySync = {
      generatedAt: dataset.generatedAt || "unavailable",
      activeDays: dataset.summary.activeDays,
    };
  } catch {
    // Keep unavailable fallback
  }

  const payload: HealthResponse = {
    status: "operational",
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    memory: {
      rssMb: toRoundedMb(mem.rss),
      heapUsedMb: toRoundedMb(mem.heapUsed),
      heapTotalMb: toRoundedMb(mem.heapTotal),
    },
    runtime: {
      nodeVersion: process.version,
      platform: process.platform,
      arch: process.arch,
    },
    build: {
      version: "1.0.0",
      commitSha: process.env.NEXT_PUBLIC_COMMIT_SHA ?? "local",
    },
    activitySync,
  };

  return NextResponse.json(payload, {
    status: 200,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
