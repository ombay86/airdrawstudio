import { neon } from '@neondatabase/serverless';

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function getSql() {
  const url = process.env.DATABASE_URL;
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
  tableEnsured = true;
}
