import { describe, expect, it } from 'vitest';

import { DeviceOutboxClient } from '../../../src/device-data/api/device-outbox.client';
import { DeviceStoreClient } from '../../../src/device-data/api/device-store.client';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { toDeviceTask, toSaveEntry } from '../../_fixtures/device-data/device-entries';
import { deviceMomentSource } from '../../_fixtures/device-data/open-device-data';

const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('device outbox on SQLite', () => {
  it('keeps a refused save out of the queue, and removes it when a newer save of the task is accepted', async () => {
    const database = await openDeviceDatabase();
    const outbox = new DeviceOutboxClient(database);
    const store = new DeviceStoreClient(database, deviceMomentSource);
    const refused = toSaveEntry('a1b2c3d4-0000-4000-8000-000000000001', taskId, 'Vitamins');
    const renamed = toSaveEntry('a1b2c3d4-0000-4000-8000-000000000002', taskId, 'Vitamins daily');
    store.saveTask(toDeviceTask(taskId, 'Vitamins'), { entry: refused, itemId: taskId });

    outbox.refuseEntry(refused, 'endCountBelowCompletions');
    const queuedAfterRefusal = outbox.readQueuedEntries().map(entry => entry.id);
    const refusals = outbox.readRefusals(taskId);
    store.saveTask(toDeviceTask(taskId, 'Vitamins daily'), { entry: renamed, itemId: taskId });
    outbox.refuseEntry(refused, 'endCountBelowCompletions');
    outbox.removeEntry(renamed);

    expect(queuedAfterRefusal).toEqual([]);
    expect(refusals).toEqual(['endCountBelowCompletions']);
    expect(outbox.readRefusedEntries()).toEqual([]);
    expect(outbox.readQueuedEntries()).toEqual([]);
  });

  it('sends a refused title again after new notes of the same task are accepted', async () => {
    const database = await openDeviceDatabase();
    const outbox = new DeviceOutboxClient(database);
    const store = new DeviceStoreClient(database, deviceMomentSource);
    const title = {
      id: 'b1b2c3d4-0000-4000-8000-000000000001',
      change: {
        type: 'updateTask' as const,
        request: { id: taskId, title: 'Vitamins', editEventId: null },
      },
    };
    const notes = {
      id: 'b1b2c3d4-0000-4000-8000-000000000002',
      change: {
        type: 'updateTask' as const,
        request: { id: taskId, notes: 'With food', editEventId: null },
      },
    };
    store.saveTask(toDeviceTask(taskId, 'Vitamins'), { entry: title, itemId: taskId });
    store.saveTask(toDeviceTask(taskId, 'Vitamins'), { entry: notes, itemId: taskId });
    outbox.refuseEntry(title, 'other');

    outbox.removeEntry(notes);

    expect(outbox.readQueuedEntries()).toEqual([title]);
  });

  it('removes a refused date move together with its refused undo', async () => {
    const database = await openDeviceDatabase();
    const outbox = new DeviceOutboxClient(database);
    const store = new DeviceStoreClient(database, deviceMomentSource);
    const move = {
      id: 'e1b2c3d4-0000-4000-8000-000000000001',
      change: {
        type: 'moveToNextDate' as const,
        request: { id: taskId, dueDate: '2026-12-17' },
      },
    };
    const undo = {
      id: 'e1b2c3d4-0000-4000-8000-000000000002',
      change: {
        type: 'undoCompletion' as const,
        request: { id: taskId, completionId: move.id },
      },
    };
    store.saveTask(toDeviceTask(taskId, 'Vitamins'), { entry: move, itemId: taskId });
    store.saveTask(toDeviceTask(taskId, 'Vitamins'), { entry: undo, itemId: taskId });

    outbox.refuseEntry(move, 'repeatDoesNotFit');
    const refusals = outbox.readRefusedEntries().map(entry => entry.id);
    outbox.refuseEntry(undo, 'undoOutdated');

    expect(refusals).toEqual([move.id]);
    expect(outbox.readRefusedEntries()).toEqual([]);
    expect(outbox.readQueuedEntries()).toEqual([]);
  });

  it('sends refused entries again only when the app version changes', async () => {
    const database = await openDeviceDatabase();
    const outbox = new DeviceOutboxClient(database);
    const store = new DeviceStoreClient(database, deviceMomentSource);
    const refused = toSaveEntry('b1b2c3d4-0000-4000-8000-000000000001', taskId, 'Vitamins');
    outbox.startVersion('build-1');
    store.saveTask(toDeviceTask(taskId, 'Vitamins'), { entry: refused, itemId: taskId });
    outbox.refuseEntry(refused, 'endCountBelowCompletions');

    outbox.startVersion('build-1');
    const queuedOnSameVersion = outbox.readQueuedEntries();
    outbox.startVersion('build-2');

    expect(queuedOnSameVersion).toEqual([]);
    expect(outbox.readQueuedEntries()).toEqual([refused]);
  });
});
