import { vi } from 'vitest';

import { DeviceTaskViewClient } from '../../../src/device-data/api/device-task-view.client';
import { IdClientFake } from '../../_fakes/id/id-client.fake';
import { openDeviceDatabase } from './device-database';
import { createOpenDeviceData } from './open-device-data';

export async function openDeviceTaskViews() {
  const database = await openDeviceDatabase();
  const deviceData = createOpenDeviceData(database);
  const { store, outbox } = await deviceData.whenOpen();
  const loadedAt = '2026-12-17T08:00:00.000Z';
  store.replaceWithServerCopy({ tasks: [], routines: [], taskViews: [], history: [], loadedAt });
  const queueChange = vi.fn();
  const deviceLoader = {
    whenOpen: () => deviceData.whenOpen(),
    whenLoaded: () => deviceData.whenOpen(),
    queueChange,
  };
  const clock = { now: () => new Date('2026-12-17T08:00:00.000Z') };
  const taskViews = new DeviceTaskViewClient({ deviceLoader, ids: new IdClientFake(), clock });
  return { taskViews, database, store, outbox, queueChange };
}
