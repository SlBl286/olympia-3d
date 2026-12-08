import { Pool } from "pg";

// Global connection pool
let pool: Pool;

export function getDbPool(): Pool {
  if (!pool) {
    const connectionString =
      process.env.DB_URL ||
      process.env.DATABASE_URL ||
      "postgresql://postgres:22021987@localhost:5432/olympia?schema=public";

    pool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30000,
    });
  }
  return pool;
}

export async function query(text: string, params?: any[]) {
  const p = getDbPool();
  return p.query(text, params);
}

