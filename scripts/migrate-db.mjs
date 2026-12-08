import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const { Pool } = pg;

function loadEnvFile() {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function ensureDatabaseExists(targetUrl) {
  try {
    const parsed = new URL(targetUrl);
    const dbName = parsed.pathname.replace(/^\//, "");
    if (!dbName || dbName === "postgres") return;

    const adminUrlObj = new URL(targetUrl);
    adminUrlObj.pathname = "/postgres";
    const adminPool = new Pool({ connectionString: adminUrlObj.toString() });
    try {
      const res = await adminPool.query("SELECT 1 FROM pg_database WHERE datname = $1", [dbName]);
      if (res.rowCount === 0) {
        const safeDbName = dbName.replace(/"/g, '""');
        await adminPool.query(`CREATE DATABASE "${safeDbName}"`);
        console.log(`✓ Created database '${dbName}' automatically.`);
      }
    } finally {
      await adminPool.end();
    }
  } catch (err) {
    console.warn(`⚠️ Could not auto-create database (${err?.message || err}); proceeding to connect directly...`);
  }
}

async function ensureSchema(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id VARCHAR(64) PRIMARY KEY,
      email VARCHAR(255) UNIQUE NOT NULL,
      username VARCHAR(100) NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      avatar VARCHAR(10) DEFAULT '⚡',
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS quizzes (
      id VARCHAR(64) PRIMARY KEY,
      user_id VARCHAR(64) REFERENCES users(id) ON DELETE CASCADE,
      title VARCHAR(255) NOT NULL,
      topic VARCHAR(255) NOT NULL,
      format VARCHAR(20) NOT NULL DEFAULT 'STANDARD',
      difficulty VARCHAR(50) DEFAULT 'Trung bình',
      time_per_question INTEGER DEFAULT 20,
      is_public BOOLEAN DEFAULT TRUE,
      questions JSONB NOT NULL,
      cnv_data JSONB,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_quizzes_public ON quizzes(is_public);
    CREATE INDEX IF NOT EXISTS idx_quizzes_user ON quizzes(user_id);
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS live_rooms (
      id VARCHAR(64) PRIMARY KEY,
      code VARCHAR(10) UNIQUE NOT NULL,
      quiz_id VARCHAR(64),
      host_id VARCHAR(64),
      host_name VARCHAR(100) NOT NULL,
      title VARCHAR(255) NOT NULL,
      topic VARCHAR(255) NOT NULL,
      format VARCHAR(20) NOT NULL DEFAULT 'STANDARD',
      is_public BOOLEAN DEFAULT TRUE,
      status VARCHAR(20) DEFAULT 'WAITING',
      players JSONB DEFAULT '[]'::jsonb,
      game_state JSONB DEFAULT '{}'::jsonb,
      questions JSONB NOT NULL,
      cnv_data JSONB,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_live_rooms_code ON live_rooms(code);
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS leaderboard (
      id VARCHAR(64) PRIMARY KEY,
      user_id VARCHAR(64) REFERENCES users(id) ON DELETE CASCADE,
      username VARCHAR(100) NOT NULL,
      room_id VARCHAR(100) NOT NULL,
      room_title VARCHAR(255) NOT NULL,
      format VARCHAR(20) NOT NULL,
      score INTEGER NOT NULL DEFAULT 0,
      accuracy INTEGER NOT NULL DEFAULT 0,
      highest_streak INTEGER DEFAULT 0,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_leaderboard_score ON leaderboard(score DESC);
    CREATE INDEX IF NOT EXISTS idx_leaderboard_format ON leaderboard(format);
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS mcp_tokens (
      id VARCHAR(64) PRIMARY KEY,
      user_id VARCHAR(64) UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash VARCHAR(128) UNIQUE NOT NULL,
      token_plain VARCHAR(128) NOT NULL,
      label VARCHAR(100) DEFAULT 'Antigravity MCP',
      last_used_at TIMESTAMP WITH TIME ZONE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_mcp_tokens_hash ON mcp_tokens(token_hash);
    CREATE INDEX IF NOT EXISTS idx_mcp_tokens_user ON mcp_tokens(user_id);
  `);
}

async function copyTable(sourcePool, targetPool, tableName, columns, jsonColumns = []) {
  const { rows } = await sourcePool.query(`SELECT ${columns.join(", ")} FROM ${tableName}`);
  if (rows.length === 0) {
    console.log(`  - ${tableName}: 0 rows (skipped)`);
    return;
  }

  const placeholders = columns.map((_, idx) => `$${idx + 1}`).join(", ");
  const sql = `INSERT INTO ${tableName} (${columns.join(", ")}) VALUES (${placeholders}) ON CONFLICT (id) DO NOTHING`;

  let inserted = 0;
  for (const row of rows) {
    const values = columns.map((col) => {
      const v = row[col];
      if (jsonColumns.includes(col) && v !== null && v !== undefined && typeof v !== "string") {
        return JSON.stringify(v);
      }
      return v;
    });
    const res = await targetPool.query(sql, values);
    inserted += res.rowCount || 0;
  }
  console.log(`  ✓ ${tableName}: ${inserted}/${rows.length} rows migrated (existing IDs preserved)`);
}

async function main() {
  loadEnvFile();

  const args = process.argv.slice(2);
  const schemaOnly = args.includes("--schema-only");
  const cliTarget = args.find((a) => !a.startsWith("--"));

  const targetUrl = (
    cliTarget ||
    process.env.TARGET_DB_URL ||
    process.env.DB_URL ||
    process.env.DATABASE_URL ||
    ""
  ).trim();
  if (!targetUrl) {
    console.error("❌ Missing DB_URL (or DATABASE_URL). Please set DB_URL in Portainer Environment Variables or .env!");
    process.exit(1);
  }

  await ensureDatabaseExists(targetUrl);
  const targetPool = new Pool({ connectionString: targetUrl });
  console.log("🔧 Ensuring schema on target database...");
  await ensureSchema(targetPool);
  console.log("✓ Schema ready on target database.");

  if (schemaOnly) {
    await targetPool.end();
    return;
  }

  const sourceUrl = process.env.SOURCE_DB_URL || process.env.DATABASE_URL;
  if (sourceUrl && sourceUrl !== targetUrl) {
    console.log("📦 Migrating data from local DB to target DB...");
    const sourcePool = new Pool({ connectionString: sourceUrl });
    try {
      await copyTable(sourcePool, targetPool, "users", [
        "id",
        "email",
        "username",
        "password_hash",
        "avatar",
        "created_at",
      ]);
      await copyTable(
        sourcePool,
        targetPool,
        "quizzes",
        [
          "id",
          "user_id",
          "title",
          "topic",
          "format",
          "difficulty",
          "time_per_question",
          "is_public",
          "questions",
          "cnv_data",
          "created_at",
        ],
        ["questions", "cnv_data"]
      );
      await copyTable(
        sourcePool,
        targetPool,
        "live_rooms",
        [
          "id",
          "code",
          "quiz_id",
          "host_id",
          "host_name",
          "title",
          "topic",
          "format",
          "is_public",
          "status",
          "players",
          "game_state",
          "questions",
          "cnv_data",
          "created_at",
        ],
        ["players", "game_state", "questions", "cnv_data"]
      );
      await copyTable(sourcePool, targetPool, "leaderboard", [
        "id",
        "user_id",
        "username",
        "room_id",
        "room_title",
        "format",
        "score",
        "accuracy",
        "highest_streak",
        "created_at",
      ]);
      console.log("🎉 Database migration completed!");
    } finally {
      await sourcePool.end();
    }
  } else {
    console.log("ℹ️ Source DB equals Target DB (schema ensured, no data copy needed).");
  }

  await targetPool.end();
}

main().catch((err) => {
  console.error("❌ Migration failed:", err);
  process.exit(1);
});
