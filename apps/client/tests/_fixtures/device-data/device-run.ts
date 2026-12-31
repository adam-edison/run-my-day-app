import type { BackgroundTask } from '@run-my-day/core/routine-run';
import { vi } from 'vitest';

import { DeviceRunClient } from '../../../src/device-data/api/device-run.client';
import { DeviceTaskClient } from '../../../src/device-data/api/device-task.client';
import type { DeviceOutboxInterface } from '../../../src/device-data/device-data.domain';
import { IdClientFake } from '../../_fakes/id/id-client.fake';
import { toSavedRun } from '../routine-run/saved-run';
import { openDeviceDatabase } from './device-database';
import {
  createOpenDeviceData,
  createOpenDeviceLoader,
  deviceMomentSource,
} from './open-device-data';

export async function openDeviceRun(painted?: Promise<void>, saved = Promise.resolve()) {
  const database = await openDeviceDatabase();
  const deviceData = createOpenDeviceData(database);
  const stores = await deviceData.whenOpen();
  const queueChange = vi.fn();
  const openLoader = createOpenDeviceLoader(deviceData, queueChange, painted);
  const deviceLoader = { ...openLoader, whenSaved: () => saved };
  const { clock } = deviceMomentSource;
  const runs = new DeviceRunClient({ deviceLoader, ids: new IdClientFake(), clock });
  const tasks = new DeviceTaskClient({ deviceLoader, ids: new IdClientFake(), clock });
  return {
    runs,
    tasks,
    store: stores.store,
    outbox: stores.outbox,
    queueChange,
    runStore: stores.runs,
  };
}

export function countWaitingRunSaves(outbox: DeviceOutboxInterface): number {
  const entries = outbox.readQueuedEntries();
  return entries.filter(({ change }) => change.type === 'saveRunningDevice').length;
}

export function acceptWaitingEntries(outbox: DeviceOutboxInterface): void {
  outbox.readQueuedEntries().forEach(entry => outbox.removeEntry(entry));
}

export function toBackgroundTask(id: string, stepTitle: string): BackgroundTask {
  const run = toSavedRun('9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a', 'Housework');
  const { runId, source, name, timeZone, steps } = run;
  return {
    id,
    hostRunId: runId,
    origin: { runId, source, name, position: 1 },
    timeZone,
    steps: steps.map(step => ({ ...step, stepTitle, runsInBackground: true })),
    currentIndex: 0,
    startedAt: Date.parse('2026-12-16T09:05:00.000Z'),
    extendedMilliseconds: 0,
    extensions: [],
    endedAt: null,
    ends: [],
    skippedStepIds: [],
  };
}
