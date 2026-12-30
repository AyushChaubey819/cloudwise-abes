import { Pool } from "pg";
import type { EstimateResponse, SavedScenario, WorkloadInput } from "./types";

declare global {
  // eslint-disable-next-line no-var
  var __cloudwisePgPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __cloudwiseSchemaReady: boolean | undefined;
}

export class DatabaseConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DatabaseConfigError";
  }
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new DatabaseConfigError(
      "DATABASE_URL is not configured. Add a free Neon or Supabase Postgres connection string to your environment variables."
    );
  }

  if (!globalThis.__cloudwisePgPool) {
    const isLocalhost =
      connectionString.includes("localhost") || connectionString.includes("127.0.0.1");

    globalThis.__cloudwisePgPool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
      ssl: isLocalhost ? false : { rejectUnauthorized: false },
    });
  }

  return globalThis.__cloudwisePgPool;
}

async function ensureSchema(pool: Pool): Promise<void> {
  if (globalThis.__cloudwiseSchemaReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS cloudwise_scenarios (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      workload_json JSONB NOT NULL,
      estimate_json JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_cloudwise_scenarios_created_at
    ON cloudwise_scenarios (created_at DESC);
  `);
  globalThis.__cloudwiseSchemaReady = true;
}

interface ScenarioRow {
  id: string;
  name: string;
  workload_json: WorkloadInput;
  estimate_json: EstimateResponse;
  created_at: Date | string;
}

function mapRow(row: ScenarioRow): SavedScenario {
  return {
    id: row.id,
    name: row.name,
    workload: row.workload_json,
    estimate: row.estimate_json,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

export async function listScenarios(): Promise<SavedScenario[]> {
  const pool = getPool();
  await ensureSchema(pool);
  const { rows } = await pool.query<ScenarioRow>(
    `SELECT id, name, workload_json, estimate_json, created_at
     FROM cloudwise_scenarios
     ORDER BY created_at DESC
     LIMIT 100`
  );
  return rows.map(mapRow);
}

export async function getScenarioById(id: string): Promise<SavedScenario | null> {
  const pool = getPool();
  await ensureSchema(pool);
  const { rows } = await pool.query<ScenarioRow>(
    `SELECT id, name, workload_json, estimate_json, created_at
     FROM cloudwise_scenarios
     WHERE id = $1
     LIMIT 1`,
    [id]
  );
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function createScenario(
  id: string,
  name: string,
  workload: WorkloadInput,
  estimate: EstimateResponse
): Promise<SavedScenario> {
  const pool = getPool();
  await ensureSchema(pool);
  const { rows } = await pool.query<ScenarioRow>(
    `INSERT INTO cloudwise_scenarios (id, name, workload_json, estimate_json)
     VALUES ($1, $2, $3::jsonb, $4::jsonb)
     RETURNING id, name, workload_json, estimate_json, created_at`,
    [id, name, JSON.stringify(workload), JSON.stringify(estimate)]
  );
  return mapRow(rows[0]);
}

export async function deleteScenarioById(id: string): Promise<boolean> {
  const pool = getPool();
  await ensureSchema(pool);
  const result = await pool.query(`DELETE FROM cloudwise_scenarios WHERE id = $1`, [id]);
  return (result.rowCount ?? 0) > 0;
}
