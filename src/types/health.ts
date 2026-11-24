export interface HealthResponse {
  status: "operational";
  timestamp: string;
  uptimeSeconds: number;
  memory: {
    rssMb: number;
    heapUsedMb: number;
    heapTotalMb: number;
  };
  runtime: {
    nodeVersion: string;
    platform: string;
    arch: string;
  };
  build: {
    version: string;
    commitSha: string;
  };
  activitySync: {
    generatedAt: string;
    activeDays: number | "unavailable";
  };
}

