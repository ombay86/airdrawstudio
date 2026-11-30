import { neon } from '@neondatabase/serverless';

function cleanDbUrl(raw: string | undefined): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function isDatabaseConfigured(): boolean {
  return cleanDbUrl(process.env.DATABASE_URL).length > 0;
}

export function getSql() {
  const url = cleanDbUrl(process.env.DATABASE_URL);
  if (!url) {
    throw new Error('DATABASE_URL belum dikonfigurasi di environment variables');
  }
  return neon(url);
}

let tableEnsured = false;

export async function ensureDoorprizeTables() {
  if (tableEnsured || !isDatabaseConfigured()) return;
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS doorprize_projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      config JSONB NOT NULL DEFAULT '{}'::jsonb,
      attendees JSONB NOT NULL DEFAULT '[]'::jsonb,
      prizes JSONB NOT NULL DEFAULT '[]'::jsonb,
      winners JSONB NOT NULL DEFAULT '[]'::jsonb,
      is_active BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS doorprize_sync_state (
      channel TEXT PRIMARY KEY,
      latest_state JSONB,
      latest_message JSONB,
      seq BIGINT NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS doorprize_screens (
      id TEXT PRIMARY KEY,
      screens JSONB NOT NULL DEFAULT '[]'::jsonb,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  tableEnsured = true;
}
