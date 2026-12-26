import { firstMediaButtons } from '@run-my-day/core/media-buttons';
import { vi } from 'vitest';

import { DeviceTaskViewClient } from '../../../src/device-data/api/device-task-view.client';
import { IdClientFake } from '../../_fakes/id/id-client.fake';
import { openDeviceDatabase } from './device-database';
import { createOpenDeviceData, createOpenDeviceLoader } from './open-device-data';

export async function openDeviceTaskViews() {
  const database = await openDeviceDatabase();
  const deviceData = createOpenDeviceData(database);
  const { store, outbox } = await deviceData.whenOpen();
  const loadedAt = '2026-12-17T08:00:00.000Z';
  store.replaceWithServerCopy({
    tasks: [],
    routines: [],
    taskViews: [],
    history: [],
    mediaButtons: firstMediaButtons,
    loadedAt,
  });
  const queueChange = vi.fn();
  const deviceLoader = createOpenDeviceLoader(deviceData, queueChange);
  const clock = { now: () => new Date('2026-12-17T08:00:00.000Z') };
  const taskViews = new DeviceTaskViewClient({ deviceLoader, ids: new IdClientFake(), clock });
  return { taskViews, database, store, outbox, queueChange };
}
