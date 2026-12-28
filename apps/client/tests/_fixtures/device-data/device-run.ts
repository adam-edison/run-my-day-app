import type { RunningDevice } from '@run-my-day/core/running-device';
import { vi } from 'vitest';

import { DeviceRunClient } from '../../../src/device-data/api/device-run.client';
import type { DeviceOutboxInterface } from '../../../src/device-data/device-data.domain';
import { IdClientFake } from '../../_fakes/id/id-client.fake';
import { openDeviceDatabase } from './device-database';
import {
  createOpenDeviceData,
  createOpenDeviceLoader,
  deviceMomentSource,
} from './open-device-data';

export async function openDeviceRun() {
  const database = await openDeviceDatabase();
  const deviceData = createOpenDeviceData(database);
  const stores = await deviceData.whenOpen();
  const queueChange = vi.fn();
  const deviceLoader = createOpenDeviceLoader(deviceData, queueChange);
  const { clock } = deviceMomentSource;
  const runs = new DeviceRunClient({ deviceLoader, ids: new IdClientFake(), clock });
  return { runs, store: stores.store, outbox: stores.outbox, queueChange, runStore: stores.runs };
}

export function readWaitingRunSaves(outbox: DeviceOutboxInterface): RunningDevice[] {
  const changes = outbox.readQueuedEntries().map(entry => entry.change);
  return changes.flatMap(change => (change.type === 'saveRunningDevice' ? [change.request] : []));
}

export function acceptWaitingEntries(outbox: DeviceOutboxInterface): void {
  outbox.readQueuedEntries().forEach(entry => outbox.removeEntry(entry));
}
