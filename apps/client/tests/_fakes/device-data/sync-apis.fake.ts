import type { SyncApis } from '@run-my-day/core/sync';

export function createSyncApisFake(): SyncApis {
  return {
    outbox: {
      readQueuedEntries: () => Promise.resolve([]),
      removeEntry: () => Promise.resolve(),
      refuseEntry: () => Promise.resolve(),
    },
    syncServer: {
      sendEntry: () => Promise.resolve({ type: 'sent' }),
      refreshRuns: () => Promise.resolve({ runs: [], background: [], elsewhere: null }),
      refresh: () => Promise.resolve('replaced'),
    },
  };
}
