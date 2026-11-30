import { NextRequest, NextResponse } from 'next/server';
import { ensureDoorprizeTables, getSql, isDatabaseConfigured } from '@/lib/db';
import { getServerSession } from '@/lib/server-auth';
import { DisplayScreen } from '@/lib/doorprize-types';

export const dynamic = 'force-dynamic';

const SCREENS_ROW_ID = 'main';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 200, headers: CORS_HEADERS });
}

/**
 * GET /api/screens
 * Publik (hanya berisi konfigurasi visual layar seperti rasio & backdrop untuk /on-air).
 */
export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { success: false, cloudEnabled: false, screens: [] },
      { headers: CORS_HEADERS }
    );
  }

  try {
    await ensureDoorprizeTables();
    const sql = getSql();
    const rows = await sql`
      SELECT screens, updated_at
      FROM doorprize_screens
      WHERE id = ${SCREENS_ROW_ID}
      LIMIT 1
    `;

    const screens: DisplayScreen[] =
      rows.length > 0 && Array.isArray((rows[0] as any).screens)
        ? (rows[0] as any).screens
        : [];

    return NextResponse.json(
      {
        success: true,
        cloudEnabled: true,
        screens,
        updatedAt: rows[0]?.updated_at || null,
      },
      { headers: CORS_HEADERS }
    );
  } catch (err: any) {
    console.error('[API /api/screens GET] Error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to load screens' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}

/**
 * POST /api/screens
 * Menyimpan seluruh konfigurasi layar (termasuk backdrop kustom) ke Neon Postgres.
 */
export async function POST(req: NextRequest) {
  const session = getServerSession();
  if (!session) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized' },
      { status: 401, headers: CORS_HEADERS }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { success: false, cloudEnabled: false },
      { headers: CORS_HEADERS }
    );
  }

  try {
    const body = await req.json();
    const screens: DisplayScreen[] = Array.isArray(body?.screens) ? body.screens : [];

    await ensureDoorprizeTables();
    const sql = getSql();
    const screensJson = JSON.stringify(screens);

    await sql`
      INSERT INTO doorprize_screens (id, screens, updated_at)
      VALUES (${SCREENS_ROW_ID}, ${screensJson}::jsonb, NOW())
      ON CONFLICT (id) DO UPDATE SET
        screens = EXCLUDED.screens,
        updated_at = NOW()
    `;

    return NextResponse.json(
      { success: true, count: screens.length, updatedAt: new Date().toISOString() },
      { headers: CORS_HEADERS }
    );
  } catch (err: any) {
    console.error('[API /api/screens POST] Error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to save screens' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
