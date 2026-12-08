import crypto from "node:crypto";
import { query } from "./db";

export interface McpAuthUser {
  id: string;
  email: string;
  username: string;
  avatar: string;
  tokenId: string;
}

export interface McpTokenRecord {
  id: string;
  userId: string;
  token: string;
  label: string;
  lastUsedAt: string | null;
  createdAt: string;
}

let tableEnsured = false;

export async function ensureMcpTokensTable(): Promise<void> {
  if (tableEnsured) return;
  await query(`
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
  tableEnsured = true;
}

export function hashMcpToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function generateMcpToken(): string {
  return `oly_mcp_${crypto.randomBytes(24).toString("hex")}`;
}

export async function getOrCreateUserMcpToken(userId: string): Promise<McpTokenRecord | null> {
  await ensureMcpTokensTable();

  const userRes = await query("SELECT id FROM users WHERE id = $1", [userId]);
  if (!userRes.rowCount) return null;

  const existing = await query(
    "SELECT id, user_id, token_plain, label, last_used_at, created_at FROM mcp_tokens WHERE user_id = $1",
    [userId]
  );

  if (existing.rowCount && existing.rowCount > 0) {
    const row = existing.rows[0];
    return {
      id: row.id,
      userId: row.user_id,
      token: row.token_plain,
      label: row.label,
      lastUsedAt: row.last_used_at,
      createdAt: row.created_at,
    };
  }

  return rotateUserMcpToken(userId);
}

export async function rotateUserMcpToken(userId: string): Promise<McpTokenRecord | null> {
  await ensureMcpTokensTable();

  const userRes = await query("SELECT id FROM users WHERE id = $1", [userId]);
  if (!userRes.rowCount) return null;

  const token = generateMcpToken();
  const tokenHash = hashMcpToken(token);
  const id = `mcptok-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;

  const res = await query(
    `INSERT INTO mcp_tokens (id, user_id, token_hash, token_plain, label, last_used_at)
     VALUES ($1, $2, $3, $4, 'Antigravity MCP', NULL)
     ON CONFLICT (user_id) DO UPDATE
     SET id = EXCLUDED.id,
         token_hash = EXCLUDED.token_hash,
         token_plain = EXCLUDED.token_plain,
         last_used_at = NULL,
         created_at = CURRENT_TIMESTAMP
     RETURNING id, user_id, token_plain, label, last_used_at, created_at`,
    [id, userId, tokenHash, token]
  );

  const row = res.rows[0];
  return {
    id: row.id,
    userId: row.user_id,
    token: row.token_plain,
    label: row.label,
    lastUsedAt: row.last_used_at,
    createdAt: row.created_at,
  };
}

export async function authenticateMcpToken(rawToken: string | null | undefined): Promise<McpAuthUser | null> {
  if (!rawToken) return null;
  const token = rawToken.trim();
  if (!token.startsWith("oly_mcp_") || token.length < 20) return null;

  await ensureMcpTokensTable();
  const tokenHash = hashMcpToken(token);

  const res = await query(
    `SELECT u.id, u.email, u.username, u.avatar, t.id AS token_id
     FROM mcp_tokens t
     INNER JOIN users u ON u.id = t.user_id
     WHERE t.token_hash = $1`,
    [tokenHash]
  );

  if (!res.rowCount || res.rowCount === 0) return null;

  const row = res.rows[0];

  // Update last_used_at asynchronously without blocking request
  query("UPDATE mcp_tokens SET last_used_at = CURRENT_TIMESTAMP WHERE id = $1", [row.token_id]).catch(() => {});

  return {
    id: row.id,
    email: row.email,
    username: row.username,
    avatar: row.avatar || "⚡",
    tokenId: row.token_id,
  };
}

export function extractBearerOrQueryToken(request: Request): string | null {
  const authHeader = request.headers.get("authorization") || request.headers.get("Authorization");
  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    return authHeader.slice(7).trim();
  }
  const xApiKey = request.headers.get("x-api-key");
  if (xApiKey) return xApiKey.trim();

  try {
    const url = new URL(request.url);
    const qToken = url.searchParams.get("token");
    if (qToken) return qToken.trim();
  } catch {}

  return null;
}
