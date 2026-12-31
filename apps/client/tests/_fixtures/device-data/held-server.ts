import type { SyncServerInterface } from '@run-my-day/core/sync';
import type { Task } from '@run-my-day/core/task';

import { openDeviceDatabase } from './device-database';
import { createOpenDeviceData } from './open-device-data';

const eventMemory = { blocks: [], toldEventIds: [] };

const loadedAt = '2026-12-17T08:00:00.000Z';

export async function openHeldServer({
  onDevice,
  onServer,
}: {
  onDevice: Task[] | null;
  onServer: Task[];
}) {
  const database = await openDeviceDatabase();
  const deviceData = createOpenDeviceData(database);
  const { store } = await deviceData.whenOpen();
  const emptyCopy = {
    tasks: [],
    routines: [],
    taskViews: [],
    playlists: [],
    blocks: [],
    playedTracks: [],
    labels: [],
    history: [],
    loadedAt,
  };

  if (onDevice !== null) {
    store.replaceWithServerCopy({ ...emptyCopy, tasks: onDevice });
  }

  const answer = Promise.withResolvers<void>();
  const refreshes: AbortSignal[] = [];
  const syncServer: SyncServerInterface = {
    sendEntry: async () => ({ type: 'sent' }),
    refreshRuns: async () => ({ runs: [], background: [], eventMemory, elsewhere: null }),
    async refresh(signal) {
      refreshes.push(signal);
      await answer.promise;
      return store.replaceWithServerCopy({ ...emptyCopy, tasks: onServer });
    },
  };
  return { deviceData, syncServer, answer, refreshes };
}
