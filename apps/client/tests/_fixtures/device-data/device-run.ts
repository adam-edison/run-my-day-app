import type { SavedRun } from '@run-my-day/core/routine-run';
import { vi } from 'vitest';

import { DeviceRunClient } from '../../../src/device-data/api/device-run.client';
import { IdClientFake } from '../../_fakes/id/id-client.fake';
import { openDeviceDatabase } from './device-database';
import { createOpenDeviceData } from './open-device-data';

const routineId = '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d';

export async function openDeviceRun() {
  const database = await openDeviceDatabase();
  const deviceData = createOpenDeviceData(database);
  const stores = await deviceData.whenOpen();
  const queueChange = vi.fn();
  const deviceLoader = {
    whenOpen: () => deviceData.whenOpen(),
    whenLoaded: () => deviceData.whenOpen(),
    queueChange,
  };
  const runs = new DeviceRunClient(deviceLoader, new IdClientFake());
  return { runs, store: stores.store, outbox: stores.outbox, queueChange };
}

export function toSavedRun(runId: string, routineName: string): SavedRun {
  return {
    runId,
    routineId,
    routineName,
    timeZone: 'America/New_York',
    steps: [
      {
        entryKey: 'shower-entry',
        routines: [{ key: routineId, name: routineName }],
        taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
        taskTitle: 'Shower',
        completionCount: 0,
        stepId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
        stepTitle: 'Shower',
        estimateSeconds: 300,
        waitForDone: false,
        loopNumber: 1,
        loopCount: 1,
        group: null,
      },
    ],
    currentIndex: 0,
    currentStartedAt: Date.parse('2026-12-16T07:00:00.000Z'),
    pausedAt: null,
    pausedMilliseconds: 0,
    runStartedAt: '2026-12-16T07:00:00.000Z',
    stepRuns: [],
    saves: [],
    savedAt: Date.parse('2026-12-16T07:01:00.000Z'),
  };
}
