import fs from "node:fs/promises";
import path from "node:path";
import { connection, NextResponse } from "next/server";
import type { HealthResponse } from "@/types/health";

function toRoundedMb(bytes: number): number {
  return Math.round((bytes / (1024 * 1024)) * 10) / 10;
}

async function readActivitySyncStatus(): Promise<HealthResponse["activitySync"]> {
  try {
    const filePath = path.join(process.cwd(), "public", "data", "activity.json");
    const raw = await fs.readFile(filePath, "utf-8");
    const parsed: unknown = JSON.parse(raw);

    if (typeof parsed !== "object" || parsed === null) {
      return { generatedAt: "unavailable", activeDays: "unavailable" };
    }

    const record = parsed as Record<string, unknown>;
    const generatedAt =
      typeof record.generatedAt === "string" && record.generatedAt.trim().length > 0
        ? record.generatedAt
        : "unavailable";

    let activeDays: number | "unavailable" = "unavailable";
    if (typeof record.summary === "object" && record.summary !== null) {
      const summary = record.summary as Record<string, unknown>;
      if (typeof summary.activeDays === "number" && Number.isFinite(summary.activeDays)) {
        activeDays = summary.activeDays;
      }
    }

    return { generatedAt, activeDays };
  } catch {
    return { generatedAt: "unavailable", activeDays: "unavailable" };
  }
}

export async function GET() {
  await connection();

  const mem = process.memoryUsage();
  const activitySync = await readActivitySyncStatus();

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

