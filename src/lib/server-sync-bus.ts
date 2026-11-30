import { EventEmitter } from 'events';
import { OnAirSyncState, SyncMessage } from './doorprize-types';

// Global singleton in Node.js process
interface GlobalSyncBus {
  emitter: EventEmitter;
  latestState: OnAirSyncState | null;
  latestMessage: SyncMessage | null;
}

const globalForSync = globalThis as unknown as {
  __DOORPRIZE_SYNC_BUS__?: GlobalSyncBus;
};

if (!globalForSync.__DOORPRIZE_SYNC_BUS__) {
  const emitter = new EventEmitter();
  emitter.setMaxListeners(200);
  globalForSync.__DOORPRIZE_SYNC_BUS__ = {
    emitter,
    latestState: null,
    latestMessage: null,
  };
}

export const syncBus = globalForSync.__DOORPRIZE_SYNC_BUS__.emitter;

export function setLatestState(state: OnAirSyncState) {
  if (globalForSync.__DOORPRIZE_SYNC_BUS__) {
    globalForSync.__DOORPRIZE_SYNC_BUS__.latestState = state;
  }
}

export function getLatestState(): OnAirSyncState | null {
  return globalForSync.__DOORPRIZE_SYNC_BUS__?.latestState || null;
}

export function setLatestMessage(message: SyncMessage) {
  if (globalForSync.__DOORPRIZE_SYNC_BUS__) {
    globalForSync.__DOORPRIZE_SYNC_BUS__.latestMessage = message;
    if (message.type === 'SYNC_FULL_STATE' && message.payload) {
      globalForSync.__DOORPRIZE_SYNC_BUS__.latestState = message.payload as OnAirSyncState;
    } else if (message.type === 'SYNC_CONFIG' && message.payload?.config) {
      const current = globalForSync.__DOORPRIZE_SYNC_BUS__.latestState;
      if (current) {
        globalForSync.__DOORPRIZE_SYNC_BUS__.latestState = {
          ...current,
          config: message.payload.config,
          timestamp: Date.now(),
        };
      }
    }
  }
}

export function getLatestMessage(): SyncMessage | null {
  return globalForSync.__DOORPRIZE_SYNC_BUS__?.latestMessage || null;
}
