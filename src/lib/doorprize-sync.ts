import { OnAirSyncState, SyncMessage } from './doorprize-types';

const CHANNEL_NAME = 'doorprize_on_air_channel_v1';
const STORAGE_SYNC_KEY = 'doorprize_sync_latest_v1';

let broadcastChannel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined') return null;
  if (!broadcastChannel && typeof BroadcastChannel !== 'undefined') {
    try {
      broadcastChannel = new BroadcastChannel(CHANNEL_NAME);
    } catch {
      broadcastChannel = null;
    }
  }
  return broadcastChannel;
}

/**
 * Broadcast sync message:
 * 1. BroadcastChannel (Same PC, same browser tabs - < 2ms)
 * 2. localStorage (Same PC, other windows - storage event)
 * 3. HTTP POST to /api/sync (Different PCs on LAN / Network - real-time SSE relay)
 */
export function broadcastSyncMessage(message: SyncMessage) {
  if (typeof window === 'undefined') return;

  const msgWithMeta: SyncMessage = {
    ...message,
    timestamp: message.timestamp || Date.now(),
  };

  // 1. Send via BroadcastChannel (local tabs)
  const ch = getChannel();
  if (ch) {
    try {
      ch.postMessage(msgWithMeta);
    } catch {}
  }

  // 2. Write to localStorage for fallback
  try {
    localStorage.setItem(STORAGE_SYNC_KEY, JSON.stringify(msgWithMeta));
  } catch {}

  // 3. Send to Server for Cross-Device LAN Realtime Sync (PC-to-PC / vMix / OBS)
  try {
    fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(msgWithMeta),
    }).catch(() => {});
  } catch {}
}

export function saveLatestSyncState(state: OnAirSyncState) {
  broadcastSyncMessage({
    type: 'SYNC_FULL_STATE',
    payload: state,
    timestamp: Date.now(),
  });
}

export function broadcastConfig(config: any) {
  broadcastSyncMessage({
    type: 'SYNC_CONFIG',
    payload: { config },
    timestamp: Date.now(),
  });
}

export function getStoredSyncState(): OnAirSyncState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_SYNC_KEY);
    if (!raw) return null;
    const msg: SyncMessage = JSON.parse(raw);
    if (msg.type === 'SYNC_FULL_STATE' && msg.payload) {
      return msg.payload as OnAirSyncState;
    }
  } catch {}
  return null;
}

/**
 * Fetch latest sync state from server (useful for remote PCs across LAN)
 */
export async function fetchServerSyncState(): Promise<{
  latestState: OnAirSyncState | null;
  latestMessage: SyncMessage | null;
} | null> {
  if (typeof window === 'undefined') return null;
  try {
    const res = await fetch('/api/sync', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    return {
      latestState: data.latestState || null,
      latestMessage: data.latestMessage || null,
    };
  } catch {
    return null;
  }
}

/**
 * Subscribe to sync messages from ALL sources:
 * - BroadcastChannel (local browser tabs)
 * - Window Storage (local windows)
 * - Server-Sent Events (SSE) (Remote PCs over Local Network / LAN)
 */
export function subscribeToSyncMessages(onMessage: (msg: SyncMessage) => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const ch = getChannel();
  const seenTimestamps = new Set<string>();

  const handleDedupedMessage = (msg: SyncMessage) => {
    if (!msg || !msg.type) return;
    // Deduplicate identical message arriving from both BroadcastChannel and SSE
    const key = `${msg.type}-${msg.timestamp || 0}-${JSON.stringify(msg.payload || '')}`;
    if (seenTimestamps.has(key)) return;
    seenTimestamps.add(key);
    // Keep set bounded
    if (seenTimestamps.size > 200) {
      const it = seenTimestamps.values();
      for (let i = 0; i < 50; i++) seenTimestamps.delete(it.next().value!);
    }

    onMessage(msg);
  };

  // 1. BroadcastChannel (Same PC)
  const handleBcMessage = (event: MessageEvent) => {
    if (event.data && event.data.type) {
      handleDedupedMessage(event.data);
    }
  };

  // 2. Storage events (Same PC)
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_SYNC_KEY && event.newValue) {
      try {
        const parsed = JSON.parse(event.newValue);
        if (parsed && parsed.type) {
          handleDedupedMessage(parsed);
        }
      } catch {}
    }
  };

  if (ch) {
    ch.addEventListener('message', handleBcMessage);
  }
  window.addEventListener('storage', handleStorage);

  // 3. Server-Sent Events (SSE) (Cross-Device LAN Realtime Sync)
  let eventSource: EventSource | null = null;
  if (typeof EventSource !== 'undefined') {
    try {
      eventSource = new EventSource('/api/sync/events');
      eventSource.onmessage = (event) => {
        try {
          if (!event.data) return;
          const parsed = JSON.parse(event.data);
          if (parsed && parsed.type) {
            handleDedupedMessage(parsed);
          }
        } catch {}
      };
      eventSource.onerror = () => {
        // Browser automatically attempts reconnect with exponential backoff
      };
    } catch {}
  }

  return () => {
    if (ch) {
      ch.removeEventListener('message', handleBcMessage);
    }
    window.removeEventListener('storage', handleStorage);
    if (eventSource) {
      try {
        eventSource.close();
      } catch {}
    }
  };
}
