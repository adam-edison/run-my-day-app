import type { InterruptStepRequest } from '@run-my-day/core/task';
import { describe, expect, it, vi } from 'vitest';

import { DeviceOutboxClient } from '../../../src/device-data/api/device-outbox.client';
import { DeviceStoreClient } from '../../../src/device-data/api/device-store.client';
import { DeviceTaskClient } from '../../../src/device-data/api/device-task.client';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { toDeviceTask, toSaveEntry } from '../../_fixtures/device-data/device-entries';

const vitaminsId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const rentId = '6e9d7c1f-9e4b-4b54-9f3a-1b2a5a8b0d22';
const loadedAt = '2026-12-17T08:00:00.000Z';

describe('device store on SQLite', () => {
  it('saves the interrupted stretch on the device and queues it for the server', async () => {
    const database = await openDeviceDatabase();
    const store = new DeviceStoreClient(database);
    const outbox = new DeviceOutboxClient(database);
    const task = toDeviceTask(vitaminsId, 'Vitamins');
    const request: InterruptStepRequest = {
      id: task.id,
      stepId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      timeSpentSeconds: 120,
      routineId: 'a1b2c3d4-0000-4000-8000-000000000001',
      runId: 'a1b2c3d4-0000-4000-8000-000000000002',
      routineName: 'Morning routine',
      completedSteps: 0,
    };
    task.steps = [
      {
        id: request.stepId,
        title: task.title,
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        status: 'interrupted',
        timeSpentSeconds: 60,
      },
    ];
    store.replaceWithServerCopy({ tasks: [task], routines: [], history: [], loadedAt });
    const stores = { store, outbox };
    const queueChange = vi.fn();
    const entryId = 'a1b2c3d4-0000-4000-8000-000000000003';
    const taskApi = new DeviceTaskClient({
      deviceLoader: {
        whenLoaded: async () => stores,
        whenOpen: async () => stores,
        queueChange,
      },
      ids: { createId: () => entryId },
      clock: { now: () => new Date(loadedAt) },
    });

    const result = await taskApi.interruptStep(request, new AbortController().signal);

    expect(result.type).toBe('interrupted');
    expect(store.readTask(task.id)?.steps[0]).toMatchObject({
      status: 'interrupted',
      timeSpentSeconds: 180,
    });
    expect(outbox.readQueuedEntries()).toEqual([
      { id: entryId, change: { type: 'interruptStep', request } },
    ]);
    expect(queueChange).toHaveBeenCalledOnce();
  });

  it('keeps the device copy while a saved change waits to be sent', async () => {
    const database = await openDeviceDatabase();
    const store = new DeviceStoreClient(database);
    const entry = toSaveEntry('c1b2c3d4-0000-4000-8000-000000000001', vitaminsId, 'Vitamins');
    store.saveTask(toDeviceTask(vitaminsId, 'Vitamins'), { entry, itemId: vitaminsId });

    const replacement = store.replaceWithServerCopy({
      tasks: [toDeviceTask(rentId, 'Pay rent')],
      routines: [],
      history: [],
      loadedAt,
    });

    expect(replacement).toBe('keptForQueuedChanges');
    expect(store.readTasks().map(task => task.title)).toEqual(['Vitamins']);
    expect(store.hasLoaded()).toBe(false);
  });

  it('takes the server copy and keeps the device version of a task whose save was refused', async () => {
    const database = await openDeviceDatabase();
    const store = new DeviceStoreClient(database);
    const outbox = new DeviceOutboxClient(database);
    const entry = toSaveEntry('d1b2c3d4-0000-4000-8000-000000000001', vitaminsId, 'Vitamins');
    store.saveTask(toDeviceTask(vitaminsId, 'Vitamins daily'), { entry, itemId: vitaminsId });
    outbox.refuseEntry(entry, 'endCountBelowCompletions');

    const replacement = store.replaceWithServerCopy({
      tasks: [toDeviceTask(vitaminsId, 'Vitamins'), toDeviceTask(rentId, 'Pay rent')],
      routines: [],
      history: [],
      loadedAt,
    });

    expect(replacement).toBe('replaced');
    expect(store.readTasks().map(task => task.title)).toEqual(['Vitamins daily', 'Pay rent']);
    expect(store.hasLoaded()).toBe(true);
  });

  it('sends the refused saves of a task again when the task is saved once more', async () => {
    const database = await openDeviceDatabase();
    const store = new DeviceStoreClient(database);
    const outbox = new DeviceOutboxClient(database);
    const refused = toSaveEntry('e1b2c3d4-0000-4000-8000-000000000001', vitaminsId, 'Vitamins');
    const other = toSaveEntry('e1b2c3d4-0000-4000-8000-000000000002', rentId, 'Pay rent');
    const next = toSaveEntry('e1b2c3d4-0000-4000-8000-000000000003', vitaminsId, 'Vitamins!');
    store.saveTask(toDeviceTask(vitaminsId, 'Vitamins'), { entry: refused, itemId: vitaminsId });
    store.saveTask(toDeviceTask(rentId, 'Pay rent'), { entry: other, itemId: rentId });
    outbox.refuseEntry(refused, 'endCountBelowCompletions');
    outbox.refuseEntry(other, 'taskLocked');

    store.saveTask(toDeviceTask(vitaminsId, 'Vitamins!'), { entry: next, itemId: vitaminsId });

    expect(outbox.readQueuedEntries().map(queued => queued.id)).toEqual([refused.id, next.id]);
    expect(outbox.readRefusals(rentId)).toEqual(['taskLocked']);
  });

  it('writes a large server copy in batches instead of one statement for each task', async () => {
    let executed = 0;
    const database = await openDeviceDatabase(() => {
      executed += 1;
    });
    const store = new DeviceStoreClient(database);
    const tasks = Array.from({ length: 3000 }, (_, index) =>
      toDeviceTask(`task-${String(index).padStart(4, '0')}`, `Task ${index + 1}`)
    );
    executed = 0;

    store.replaceWithServerCopy({ tasks, routines: [], history: [], loadedAt });

    expect(executed).toBeLessThan(100);
    expect(store.readTasks()).toHaveLength(tasks.length);
  });

  it('reads every task after more rows than one page', async () => {
    const database = await openDeviceDatabase();
    const store = new DeviceStoreClient(database);
    const count = 250;
    const tasks = Array.from({ length: count }, (_, index) =>
      toDeviceTask(`task-${String(index).padStart(4, '0')}`, `Task ${index + 1}`)
    );

    store.replaceWithServerCopy({ tasks, routines: [], history: [], loadedAt });

    expect(store.readTasks().map(task => task.title)).toEqual(tasks.map(task => task.title));
  });
});
