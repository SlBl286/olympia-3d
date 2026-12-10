import { Client, Pool } from 'pg';

async function init() {
  const connString = process.env.DATABASE_URL || "postgresql://postgres:22021987@localhost:5432/olympia?schema=public";
  const defaultUrl = connString.replace('/olympia', '/postgres');

  console.log("Checking if olympia database exists...");
  const adminClient = new Client({ connectionString: defaultUrl });
  await adminClient.connect();

  const check = await adminClient.query("SELECT 1 FROM pg_database WHERE datname='olympia'");
  if (check.rowCount === 0) {
    await adminClient.query('CREATE DATABASE olympia');
    console.log("✓ Created database 'olympia' successfully!");
  } else {
    console.log("✓ Database 'olympia' already exists.");
  }
  await adminClient.end();

  // Connect to olympia database and create tables
  console.log("Connecting to 'olympia' database to initialize tables...");
  const pool = new Pool({ connectionString: connString });
  
  // Create users table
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
  console.log("✓ Table 'users' verified.");

  // Create quizzes table (Supports Public and Private quiz sets!)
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
  console.log("✓ Table 'quizzes' verified.");

  // Create live_rooms table (Lobby for host to invite players and click Start!)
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
  console.log("✓ Table 'live_rooms' verified.");

  // Create leaderboard table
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
      correct_count INTEGER DEFAULT 0,
      total_questions INTEGER DEFAULT 0,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_leaderboard_score ON leaderboard(score DESC);
    CREATE INDEX IF NOT EXISTS idx_leaderboard_format ON leaderboard(format);
  `);
  console.log("✓ Table 'leaderboard' verified.");

  // Create mcp_tokens table (Per-account MCP integration tokens)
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
  console.log("✓ Table 'mcp_tokens' verified.");

  await pool.end();
  console.log("🎉 All tables (users, quizzes, live_rooms, leaderboard) initialized successfully!");
}

init().catch(err => {
  console.error("DB Init Error:", err);
  process.exit(1);
});
