import type { Task } from '@run-my-day/core/task';
import { vi } from 'vitest';

import { DeviceTaskClient } from '../../../src/device-data/api/device-task.client';
import { IdClientFake } from '../../_fakes/id/id-client.fake';
import { openDeviceDatabase } from './device-database';
import { createOpenDeviceData, createOpenDeviceLoader } from './open-device-data';

export async function openDeviceTasks(tasks: Task[]) {
  const database = await openDeviceDatabase();
  const deviceData = createOpenDeviceData(database);
  const { store, outbox } = await deviceData.whenOpen();
  const loadedAt = '2026-12-27T08:00:00.000Z';
  const otherLists = {
    routines: [],
    taskViews: [],
    playlists: [],
    playedTracks: [],
    blocks: [],
    labels: [],
  };
  store.replaceWithServerCopy({ tasks, ...otherLists, history: [], loadedAt });
  const queueChange = vi.fn();
  const deviceLoader = createOpenDeviceLoader(deviceData, queueChange);
  const clock = { now: () => new Date('2026-12-27T08:00:00.000Z') };
  const client = new DeviceTaskClient({ deviceLoader, ids: new IdClientFake(), clock });
  return { client, store, outbox, queueChange };
}
