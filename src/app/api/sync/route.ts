import { NextRequest, NextResponse } from 'next/server';
import {
  syncBus,
  setLatestMessage,
  getLatestState,
  getLatestMessage,
} from '@/lib/server-sync-bus';
import { getServerSession } from '@/lib/server-auth';
import { ensureDoorprizeTables, getSql, isDatabaseConfigured } from '@/lib/db';
import { SyncMessage } from '@/lib/doorprize-types';

export const dynamic = 'force-dynamic';

const DEFAULT_CHANNEL = 'main';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: CORS_HEADERS,
  });
}

export async function GET() {
  // Prefer Neon Postgres when configured (required for Vercel Serverless multi-instance sync)
  if (isDatabaseConfigured()) {
    try {
      await ensureDoorprizeTables();
      const sql = getSql();
      const rows = await sql`
        SELECT latest_state, latest_message, seq, updated_at
        FROM doorprize_sync_state
        WHERE channel = ${DEFAULT_CHANNEL}
        LIMIT 1
      `;

      if (rows.length > 0) {
        const row: any = rows[0];
        return NextResponse.json(
          {
            success: true,
            latestState: row.latest_state || getLatestState(),
            latestMessage: row.latest_message || getLatestMessage(),
            seq: Number(row.seq || 0),
            timestamp: row.updated_at ? new Date(row.updated_at).getTime() : Date.now(),
          },
          { headers: CORS_HEADERS }
        );
      }
    } catch (err) {
      console.error('[API /api/sync GET] DB fallback to memory:', err);
    }
  }

  return NextResponse.json(
    {
      success: true,
      latestState: getLatestState(),
      latestMessage: getLatestMessage(),
      seq: 0,
      timestamp: Date.now(),
    },
    { headers: CORS_HEADERS }
  );
}

export async function POST(req: NextRequest) {
  const session = getServerSession();
  if (!session) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized: operator login required' },
      { status: 401, headers: CORS_HEADERS }
    );
  }

  try {
    const message: SyncMessage = await req.json();
    if (!message || !message.type) {
      return NextResponse.json(
        { success: false, error: 'Invalid sync message' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    // 1. Update in-memory bus (instant for local LAN / VPS SSE)
    setLatestMessage(message);
    syncBus.emit('sync', message);

    // 2. Persist important commands & full state to Neon Postgres (Vercel Serverless compatible)
    // Skip high-frequency CMD_SPIN_TICK so we don't flood database writes during reel spinning
    if (isDatabaseConfigured() && message.type !== 'CMD_SPIN_TICK') {
      try {
        await ensureDoorprizeTables();
        const sql = getSql();
        const msgJson = JSON.stringify(message);
        const isFullState = message.type === 'SYNC_FULL_STATE' && message.payload;
        const isConfigSync = message.type === 'SYNC_CONFIG' && message.payload?.config;

        if (isFullState) {
          const stateJson = JSON.stringify(message.payload);
          await sql`
            INSERT INTO doorprize_sync_state (channel, latest_state, latest_message, seq, updated_at)
            VALUES (${DEFAULT_CHANNEL}, ${stateJson}::jsonb, ${msgJson}::jsonb, 1, NOW())
            ON CONFLICT (channel) DO UPDATE SET
              latest_state = EXCLUDED.latest_state,
              latest_message = CASE
                WHEN doorprize_sync_state.latest_message->>'type' IN ('CMD_SPIN_START', 'CMD_SPIN_FINISH', 'CMD_CONFIRM_WINNER', 'CMD_CURTAIN_TOGGLE')
                  AND (EXTRACT(EPOCH FROM (NOW() - doorprize_sync_state.updated_at)) < 1.5)
                THEN doorprize_sync_state.latest_message
                ELSE EXCLUDED.latest_message
              END,
              seq = doorprize_sync_state.seq + 1,
              updated_at = NOW()
          `;
        } else if (isConfigSync) {
          const configJson = JSON.stringify(message.payload.config);
          await sql`
            INSERT INTO doorprize_sync_state (channel, latest_state, latest_message, seq, updated_at)
            VALUES (
              ${DEFAULT_CHANNEL},
              jsonb_build_object('config', ${configJson}::jsonb),
              ${msgJson}::jsonb,
              1,
              NOW()
            )
            ON CONFLICT (channel) DO UPDATE SET
              latest_state = CASE
                WHEN doorprize_sync_state.latest_state IS NOT NULL
                THEN jsonb_set(doorprize_sync_state.latest_state, '{config}', ${configJson}::jsonb, true)
                ELSE jsonb_build_object('config', ${configJson}::jsonb)
              END,
              latest_message = EXCLUDED.latest_message,
              seq = doorprize_sync_state.seq + 1,
              updated_at = NOW()
          `;
        } else {
          await sql`
            INSERT INTO doorprize_sync_state (channel, latest_message, seq, updated_at)
            VALUES (${DEFAULT_CHANNEL}, ${msgJson}::jsonb, 1, NOW())
            ON CONFLICT (channel) DO UPDATE SET
              latest_message = EXCLUDED.latest_message,
              seq = doorprize_sync_state.seq + 1,
              updated_at = NOW()
          `;
        }
      } catch (dbErr) {
        console.error('[API /api/sync POST] DB persist warning:', dbErr);
      }
    }

    return NextResponse.json(
      {
        success: true,
        timestamp: Date.now(),
      },
      { headers: CORS_HEADERS }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to process sync message' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
