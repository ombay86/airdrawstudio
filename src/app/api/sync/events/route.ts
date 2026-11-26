import { NextRequest } from 'next/server';
import { syncBus, getLatestState } from '@/lib/server-sync-bus';
import { SyncMessage } from '@/lib/doorprize-types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  let isClosed = false;

  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder();

      const sendEvent = (data: any) => {
        if (isClosed) return;
        try {
          const payload = `data: ${JSON.stringify(data)}\n\n`;
          controller.enqueue(encoder.encode(payload));
        } catch {}
      };

      // 1. Initial connection message with latest full state if exists
      const latestState = getLatestState();
      if (latestState) {
        sendEvent({
          type: 'SYNC_FULL_STATE',
          payload: latestState,
          timestamp: Date.now(),
        });
      }

      // 2. Real-time message listener
      const handleSync = (msg: SyncMessage) => {
        sendEvent(msg);
      };

      syncBus.on('sync', handleSync);

      // 3. Keepalive ping every 15s
      const pingInterval = setInterval(() => {
        if (isClosed) {
          clearInterval(pingInterval);
          return;
        }
        try {
          controller.enqueue(encoder.encode(': ping\n\n'));
        } catch {
          isClosed = true;
          clearInterval(pingInterval);
        }
      }, 15000);

      // Clean up on disconnect
      req.signal.addEventListener('abort', () => {
        isClosed = true;
        clearInterval(pingInterval);
        syncBus.off('sync', handleSync);
        try {
          controller.close();
        } catch {}
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
