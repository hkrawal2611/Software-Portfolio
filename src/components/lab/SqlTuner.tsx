"use client";

import { useEffect, useRef, useState } from "react";
import type { AsyncDuckDB, AsyncDuckDBConnection } from "@duckdb/duckdb-wasm";
import { Database, Play, Terminal, FileCode2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface PresetChallenge {
  id: string;
  label: string;
  subtitle: string;
  naiveSql: string;
  optimizedSql: string;
  note: string;
}

const PRESETS: PresetChallenge[] = [
  {
    id: "pushdown",
    label: "1. Filter Pushdown & Projection",
    subtitle: "SELECT * wrapper vs. column pruning & selective predicate",
    naiveSql: `SELECT *
FROM (
  SELECT * FROM events
) sub
WHERE sub.status_code >= 500
  AND sub.service = 'sql-engine'
ORDER BY sub.latency_ms DESC
LIMIT 25;`,
    optimizedSql: `SELECT
  event_id,
  tenant_id,
  status_code,
  latency_ms,
  created_at
FROM events
WHERE service = 'sql-engine'
  AND status_code >= 500
ORDER BY latency_ms DESC
LIMIT 25;`,
    note: "Projecting only required columns shrinks columnar vector decompression and avoids carrying wide strings through the Top-N heap sort.",
  },
  {
    id: "qualify",
    label: "2. Window Top-N per Tenant",
    subtitle: "Subquery materialization vs. native QUALIFY Top-N",
    naiveSql: `SELECT *
FROM (
  SELECT
    *,
    ROW_NUMBER() OVER (
      PARTITION BY tenant_id
      ORDER BY latency_ms DESC
    ) AS rn
  FROM events
) ranked
WHERE rn = 1
ORDER BY latency_ms DESC
LIMIT 50;`,
    optimizedSql: `SELECT
  tenant_id,
  service,
  status_code,
  latency_ms
FROM events
QUALIFY ROW_NUMBER() OVER (
  PARTITION BY tenant_id
  ORDER BY latency_ms DESC
) = 1
ORDER BY latency_ms DESC
LIMIT 50;`,
    note: "DuckDB's QUALIFY clause prunes wide columns early and streams window ranking without wrapping an unpruned subquery.",
  },
  {
    id: "p95",
    label: "3. P95 Latency Aggregation",
    subtitle: "Post-aggregation HAVING filter vs. pre-filtered WHERE pushdown",
    naiveSql: `SELECT
  service,
  status_code,
  COUNT(*) AS total_events,
  ROUND(quantile_cont(latency_ms, 0.95), 2) AS p95_ms
FROM events
GROUP BY service, status_code
HAVING status_code >= 400
ORDER BY p95_ms DESC;`,
    optimizedSql: `SELECT
  service,
  status_code,
  COUNT(*) AS total_events,
  ROUND(quantile_cont(latency_ms, 0.95), 2) AS p95_ms
FROM events
WHERE status_code >= 400
GROUP BY service, status_code
ORDER BY p95_ms DESC;`,
    note: "Filtering status_code >= 400 before grouping eliminates ~80% of healthy 200 OK rows before quantile sorting and hash table accumulation.",
  },
];

const SEED_SQL = `CREATE OR REPLACE TABLE events AS
SELECT
  i::INTEGER AS event_id,
  'tenant_' || lpad(((i % 50) + 1)::VARCHAR, 2, '0') AS tenant_id,
  CASE (i % 5)
    WHEN 0 THEN 'auth-gateway'
    WHEN 1 THEN 'billing-api'
    WHEN 2 THEN 'sql-engine'
    WHEN 3 THEN 'ingest-worker'
    ELSE 'vector-search'
  END AS service,
  CASE
    WHEN i % 47 = 0 THEN 500
    WHEN i % 29 = 0 THEN 503
    WHEN i % 13 = 0 THEN 429
    WHEN i % 7 = 0 THEN 404
    ELSE 200
  END AS status_code,
  ROUND(
    12.0 + ((i * 37) % 180) +
    CASE
      WHEN i % 47 = 0 THEN 620.0
      WHEN i % 13 = 0 THEN 190.0
      ELSE 0.0
    END,
    2
  ) AS latency_ms,
  TIMESTAMP '2026-11-01 00:00:00' + INTERVAL (i * 42) SECOND AS created_at
FROM range(1, 50001) t(i);`;

type EnginePhase = "idle" | "booting" | "ready" | "error";

interface QueryResultState {
  columns: string[];
  rows: Array<Record<string, string>>;
  totalRows: number;
  elapsedMs: number;
  explainText: string | null;
}

function formatSqlCell(value: unknown): string {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "bigint") return value.toString();
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  return String(value);
}

export function SqlTuner() {
  const [phase, setPhase] = useState<EnginePhase>("idle");
  const [bootMessage, setBootMessage] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [activePresetId, setActivePresetId] = useState<string>(PRESETS[0].id);
  const [variant, setVariant] = useState<"naive" | "optimized">("naive");
  const [sql, setSql] = useState<string>(PRESETS[0].naiveSql);
  const [showExplain, setShowExplain] = useState<boolean>(true);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [result, setResult] = useState<QueryResultState | null>(null);

  const dbRef = useRef<AsyncDuckDB | null>(null);
  const connRef = useRef<AsyncDuckDBConnection | null>(null);

  useEffect(() => {
    return () => {
      const conn = connRef.current;
      const db = dbRef.current;
      connRef.current = null;
      dbRef.current = null;
      if (conn) {
        void conn.close().catch(() => {});
      }
      if (db) {
        void db.terminate().catch(() => {});
      }
    };
  }, []);

  const activePreset = PRESETS.find((p) => p.id === activePresetId) ?? PRESETS[0];

  const bootEngine = async () => {
    if (phase === "booting" || phase === "ready") return;
    setPhase("booting");
    setErrorMessage(null);

    try {
      setBootMessage("Loading DuckDB-Wasm runtime...");
      const duckdb = await import("@duckdb/duckdb-wasm");

      setBootMessage("Selecting optimal WASM bundle...");
      const bundles = duckdb.getJsDelivrBundles();
      const bundle = await duckdb.selectBundle(bundles);

      if (!bundle.mainWorker) {
        throw new Error("DuckDB bundle did not provide a mainWorker script.");
      }

      setBootMessage("Spawning same-origin Web Worker...");
      const workerBlob = new Blob([`importScripts("${bundle.mainWorker}");`], {
        type: "text/javascript",
      });
      const workerUrl = URL.createObjectURL(workerBlob);
      const worker = new Worker(workerUrl);

      const silentLogger = {
        log: () => {},
      };

      const db = new duckdb.AsyncDuckDB(silentLogger, worker);
      await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
      URL.revokeObjectURL(workerUrl);

      setBootMessage("Seeding 50,000 synthetic telemetry rows...");
      const conn = await db.connect();
      await conn.query(SEED_SQL);

      dbRef.current = db;
      connRef.current = conn;
      setPhase("ready");
      setBootMessage("Engine ready · 50,000 rows loaded in memory");
    } catch (err) {
      setPhase("error");
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to initialize DuckDB-Wasm engine."
      );
    }
  };

  const runSql = async (queryOverride?: string) => {
    const conn = connRef.current;
    if (!conn || phase !== "ready") return;

    const queryToRun = (queryOverride ?? sql).trim();
    if (!queryToRun) return;

    setIsRunning(true);
    setErrorMessage(null);

    try {
      const start = performance.now();
      const table = await conn.query(queryToRun);
      const elapsedMs = performance.now() - start;

      const columns = table.schema.fields.map((field) => field.name);
      const limit = Math.min(50, table.numRows);
      const rows: Array<Record<string, string>> = [];

      for (let i = 0; i < limit; i++) {
        const rawRow = table.get(i);
        if (!rawRow) continue;
        const jsonRow = rawRow.toJSON() as Record<string, unknown>;
        const formattedRow: Record<string, string> = {};
        for (const col of columns) {
          formattedRow[col] = formatSqlCell(jsonRow[col]);
        }
        rows.push(formattedRow);
      }

      let explainText: string | null = null;
      if (showExplain) {
        try {
          const cleanForExplain = queryToRun.replace(/;+\s*$/, "");
          const explainTable = await conn.query(`EXPLAIN ${cleanForExplain}`);
          const explainLines: string[] = [];
          for (let i = 0; i < explainTable.numRows; i++) {
            const row = explainTable.get(i);
            if (!row) continue;
            const obj = row.toJSON() as Record<string, unknown>;
            const val = obj.explain_value ?? Object.values(obj).join(" | ");
            explainLines.push(formatSqlCell(val));
          }
          explainText = explainLines.join("\n");
        } catch {
          explainText = "EXPLAIN plan unavailable for this statement.";
        }
      }

      setResult({
        columns,
        rows,
        totalRows: table.numRows,
        elapsedMs,
        explainText,
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Query execution failed.");
    } finally {
      setIsRunning(false);
    }
  };

  const handleSelectPreset = (preset: PresetChallenge) => {
    setActivePresetId(preset.id);
    const nextSql = variant === "naive" ? preset.naiveSql : preset.optimizedSql;
    setSql(nextSql);
  };

  const handleToggleVariant = (nextVariant: "naive" | "optimized") => {
    setVariant(nextVariant);
    const nextSql =
      nextVariant === "naive" ? activePreset.naiveSql : activePreset.optimizedSql;
    setSql(nextSql);
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = sql.slice(0, start) + "  " + sql.slice(end);
      setSql(next);
      requestAnimationFrame(() => {
        target.selectionStart = start + 2;
        target.selectionEnd = start + 2;
      });
    } else if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      void runSql();
    }
  };

  if (phase === "idle" || phase === "booting" || phase === "error") {
    return (
      <div className="rounded-lg border border-hairline bg-surface p-8 flex flex-col items-center justify-center text-center space-y-5 min-h-[360px]">
        <div className="p-3 rounded-lg border border-hairline bg-surface-subtle">
          <Database className="w-5 h-5 text-accent" />
        </div>

        <div className="space-y-2 max-w-lg">
          <h3 className="text-base font-medium text-ink">
            In-Browser DuckDB-Wasm SQL Query Tuner
          </h3>
          <p className="text-xs text-ink-secondary leading-relaxed">
            Runs 100% inside your browser via WebAssembly with zero server calls. Booting loads
            the engine lazily and seeds an in-memory <code className="font-mono text-ink">events</code>{" "}
            table with <span className="font-mono tabular-nums text-accent-text">50,000</span> synthetic
            telemetry rows.
          </p>
        </div>

        {phase === "booting" ? (
          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-md border border-hairline bg-surface-subtle font-mono text-xs text-accent-text">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-accent" />
            </span>
            <span>{bootMessage}</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void bootEngine()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-accent-border bg-accent-surface hover:border-accent text-xs font-mono text-accent-text transition-colors"
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Boot DuckDB-Wasm Engine</span>
          </button>
        )}

        {phase === "error" && errorMessage && (
          <div className="flex items-center gap-2 text-xs font-mono text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/20 border border-[#EF4444]/40 px-3 py-2 rounded-md max-w-lg">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Engine Status + Presets */}
      <div className="rounded-lg border border-hairline bg-surface p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-hairline/80 pb-3">
          <div className="flex items-center gap-2 text-xs font-mono text-ink">
            <span className="h-2 w-2 rounded-full bg-accent" />
            <span>DuckDB-Wasm Ready</span>
            <span className="text-hairline-hover">&bull;</span>
            <span className="text-ink-muted tabular-nums">events (50,000 rows)</span>
          </div>
          <span className="text-[11px] font-mono text-ink-muted">
            Schema: event_id, tenant_id, service, status_code, latency_ms, created_at
          </span>
        </div>

        {/* Preset Challenge Selector */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {PRESETS.map((preset) => {
            const active = preset.id === activePresetId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset)}
                className={cn(
                  "text-left p-3 rounded-md border transition-colors space-y-1",
                  active
                    ? "border-accent-border bg-accent-surface text-ink"
                    : "border-hairline bg-surface-subtle text-ink-secondary hover:border-hairline-hover hover:text-ink"
                )}
              >
                <div className="text-xs font-mono font-medium">{preset.label}</div>
                <div className="text-[11px] text-ink-muted leading-snug">{preset.subtitle}</div>
              </button>
            );
          })}
        </div>

        {/* Variant Switcher + Note */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div
            className="inline-flex items-center p-1 rounded-md border border-hairline bg-surface-subtle self-start"
            role="group"
            aria-label="Query variant"
          >
            <button
              type="button"
              onClick={() => handleToggleVariant("naive")}
              className={cn(
                "px-3 py-1 text-xs font-mono rounded transition-colors",
                variant === "naive"
                  ? "bg-surface-elevated text-ink font-medium border border-hairline-hover/80"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              Naive
            </button>
            <button
              type="button"
              onClick={() => handleToggleVariant("optimized")}
              className={cn(
                "px-3 py-1 text-xs font-mono rounded transition-colors",
                variant === "optimized"
                  ? "bg-accent-surface text-accent-text border border-accent-border font-medium"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              Optimized
            </button>
          </div>

          <p className="text-xs text-ink-secondary leading-relaxed flex-1 sm:text-right">
            {activePreset.note}
          </p>
        </div>
      </div>

      {/* SQL Editor */}
      <div className="rounded-lg border border-hairline bg-surface overflow-hidden">
        <div className="px-4 py-2.5 border-b border-hairline/80 bg-surface-subtle flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-mono text-ink-muted">
            <FileCode2 className="w-3.5 h-3.5 text-accent" />
            <span>query.sql</span>
            <span className="text-ink-muted text-[11px] hidden sm:inline">
              (Tab indents &bull; Cmd/Ctrl+Enter runs)
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowExplain((v) => !v)}
              className={cn(
                "px-2.5 py-1 rounded border font-mono text-[11px] transition-colors",
                showExplain
                  ? "border-hairline-hover bg-surface-elevated text-ink"
                  : "border-hairline bg-surface text-ink-muted hover:text-ink"
              )}
            >
              Explain Plan: {showExplain ? "ON" : "OFF"}
            </button>

            <button
              type="button"
              onClick={() => void runSql()}
              disabled={isRunning}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded border border-accent-border bg-accent-surface hover:border-accent font-mono text-xs text-accent-text transition-colors disabled:opacity-50"
            >
              <Play className="w-3 h-3" />
              <span>{isRunning ? "Running..." : "Run Query"}</span>
            </button>
          </div>
        </div>

        <textarea
          value={sql}
          onChange={(e) => setSql(e.target.value)}
          onKeyDown={handleEditorKeyDown}
          rows={9}
          spellCheck={false}
          aria-label="SQL query editor"
          className="w-full bg-canvas p-4 font-mono text-xs text-ink leading-relaxed focus:outline-none resize-y"
        />
      </div>

      {/* Error Box */}
      {errorMessage && (
        <div className="rounded-lg border border-[#EF4444]/50 bg-red-50 dark:bg-red-950/20 p-4 flex items-start gap-2.5 text-xs font-mono text-red-600 dark:text-red-400">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Results & Execution Telemetry */}
      {result && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg border border-hairline bg-surface p-3.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-ink-muted">
                Execution Time
              </div>
              <div className="text-lg font-mono font-semibold tabular-nums text-accent-text">
                {result.elapsedMs.toFixed(2)} ms
              </div>
            </div>
            <div className="rounded-lg border border-hairline bg-surface p-3.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-ink-muted">
                Rows Returned
              </div>
              <div className="text-lg font-mono font-semibold tabular-nums text-ink">
                {result.totalRows.toLocaleString()}
              </div>
            </div>
            <div className="rounded-lg border border-hairline bg-surface p-3.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-ink-muted">
                Table Volume
              </div>
              <div className="text-lg font-mono font-semibold tabular-nums text-ink-secondary">
                50,000 rows
              </div>
            </div>
          </div>

          {/* Results Table */}
          <div className="rounded-lg border border-hairline bg-surface overflow-hidden">
            <div className="px-4 py-2.5 border-b border-hairline/80 flex items-center justify-between text-xs font-mono text-ink-secondary">
              <span>Query Output</span>
              <span className="tabular-nums text-ink-muted">
                Showing {result.rows.length} of {result.totalRows} rows (capped at 50)
              </span>
            </div>

            {result.rows.length === 0 ? (
              <div className="p-6 text-center text-xs font-mono text-ink-muted">
                Query returned 0 rows.
              </div>
            ) : (
              <div className="overflow-x-auto max-h-[340px]">
                <table className="w-full text-left border-collapse font-mono text-xs">
                  <thead className="sticky top-0 bg-surface border-b border-hairline">
                    <tr>
                      {result.columns.map((col) => (
                        <th
                          key={col}
                          className="px-3.5 py-2 font-medium text-ink whitespace-nowrap"
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline/60">
                    {result.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-surface-elevated/40">
                        {result.columns.map((col) => (
                          <td
                            key={col}
                            className="px-3.5 py-2 text-ink-secondary tabular-nums whitespace-nowrap"
                          >
                            {row[col]}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Explain Plan Output */}
          {showExplain && result.explainText && (
            <div className="rounded-lg border border-hairline bg-surface overflow-hidden">
              <div className="px-4 py-2 border-b border-hairline/80 text-xs font-mono text-ink-secondary">
                EXPLAIN Physical Plan
              </div>
              <pre className="p-4 bg-canvas font-mono text-[11px] text-ink-secondary overflow-x-auto leading-relaxed whitespace-pre">
                {result.explainText}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

