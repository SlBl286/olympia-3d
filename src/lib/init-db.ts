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

  // Now connect to olympia database and create tables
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

  // Create leaderboard table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS leaderboard (
      id VARCHAR(64) PRIMARY KEY,
      user_id VARCHAR(64) REFERENCES users(id) ON DELETE CASCADE,
      username VARCHAR(100) NOT NULL,
      room_id VARCHAR(100) NOT NULL,
      room_title VARCHAR(255) NOT NULL,
      format VARCHAR(20) NOT NULL, -- 'STANDARD' or 'OLYMPIA'
      score INTEGER NOT NULL DEFAULT 0,
      accuracy INTEGER NOT NULL DEFAULT 0, -- percentage
      highest_streak INTEGER DEFAULT 0,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `);
  console.log("✓ Table 'leaderboard' verified.");

  // Create index
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_leaderboard_score ON leaderboard(score DESC);
    CREATE INDEX IF NOT EXISTS idx_leaderboard_format ON leaderboard(format);
  `);

  await pool.end();
  console.log("🎉 Database and tables initialized successfully!");
}

init().catch(err => {
  console.error("DB Init Error:", err);
  process.exit(1);
});

