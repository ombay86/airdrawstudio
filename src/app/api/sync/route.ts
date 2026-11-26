import { NextRequest, NextResponse } from 'next/server';
import {
  syncBus,
  setLatestMessage,
  getLatestState,
  getLatestMessage,
} from '@/lib/server-sync-bus';
import { getServerSession } from '@/lib/server-auth';
import { SyncMessage } from '@/lib/doorprize-types';

export const dynamic = 'force-dynamic';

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
  return NextResponse.json(
    {
      success: true,
      latestState: getLatestState(),
      latestMessage: getLatestMessage(),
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

    setLatestMessage(message);
    syncBus.emit('sync', message);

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
