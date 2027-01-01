import { describe, expect, it } from 'vitest';

import { deviceLoad } from '../../../src/device-data/device-data.schema';
import { openDeviceTaskViews } from '../../_fixtures/device-data/device-task-views';

const viewId = '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c';
const vitaminsId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const rentId = '6e9d7c1f-9e4b-4b54-9f3a-1b2a5a8b0d22';
const emptyFilter = { type: 'group' as const, match: 'all' as const, conditions: [] };
const newView = {
  name: ' Errands ',
  filter: emptyFilter,
  sorts: [],
  manualOrder: [],
  limit: null,
};

describe('device task views on SQLite', () => {
  it('saves a new view on the device with a trimmed name, and queues its creation', async () => {
    const { taskViews, outbox, queueChange } = await openDeviceTaskViews();
    const { signal } = new AbortController();

    const created = await taskViews.createTaskView({ ...newView, operationId: viewId });

    expect(created).toEqual({
      id: viewId,
      createdAt: '2026-12-17T08:00:00.000Z',
      name: 'Errands',
      filter: emptyFilter,
      sorts: [],
      manualOrder: [],
      limit: null,
    });
    await expect(taskViews.listTaskViews(signal)).resolves.toEqual([created]);
    expect(outbox.readQueuedEntries()).toEqual([
      {
        id: viewId,
        change: {
          type: 'createTaskView',
          request: {
            name: 'Errands',
            filter: emptyFilter,
            sorts: [],
            manualOrder: [],
            limit: null,
            operationId: viewId,
          },
        },
      },
    ]);
    expect(queueChange).toHaveBeenCalledTimes(1);
  });

  it('fails to list views on a device that loaded its copy before views were part of it', async () => {
    const { taskViews, database } = await openDeviceTaskViews();
    const { signal } = new AbortController();
    database.delete(deviceLoad).run();
    database.insert(deviceLoad).values({ id: 1, loadedAt: '2026-12-16T08:00:00.000Z' }).run();

    await expect(taskViews.listTaskViews(signal)).rejects.toThrow(
      'This device has no copy of the task views yet'
    );
  });

  it('saves each change of a view on the device, and queues them in order', async () => {
    const { taskViews, outbox } = await openDeviceTaskViews();
    const { signal } = new AbortController();
    const sorts = [{ property: 'manual' as const, direction: 'ascending' as const }];
    await taskViews.createTaskView({ ...newView, operationId: viewId });

    await taskViews.updateTaskView({ id: viewId, filter: emptyFilter, sorts }, signal);
    await taskViews.renameTaskView({ id: viewId, name: ' Books ' }, signal);
    await taskViews.saveManualOrder({ id: viewId, taskIds: [rentId] }, signal);
    await taskViews.addToManualOrder({ id: viewId, taskIds: [rentId, vitaminsId] }, signal);

    const [view] = await taskViews.listTaskViews(signal);
    expect(view).toMatchObject({ name: 'Books', sorts, manualOrder: [rentId, vitaminsId] });
    expect(outbox.readQueuedEntries().map(entry => entry.change.type)).toEqual([
      'createTaskView',
      'updateTaskView',
      'renameTaskView',
      'saveManualOrder',
      'addToManualOrder',
    ]);
  });

  it('deletes a view from the device, and reports a later change to it as missing', async () => {
    const { taskViews, outbox } = await openDeviceTaskViews();
    const { signal } = new AbortController();
    await taskViews.createTaskView({ ...newView, operationId: viewId });

    await taskViews.deleteTaskView({ id: viewId }, signal);
    const result = await taskViews.saveManualOrder({ id: viewId, taskIds: [rentId] }, signal);

    expect(result).toEqual({ type: 'missing' });
    await expect(taskViews.listTaskViews(signal)).resolves.toEqual([]);
    expect(outbox.readQueuedEntries().map(entry => entry.change.type)).toEqual([
      'createTaskView',
      'deleteTaskView',
    ]);
  });

  it('takes the views of the server, and keeps the device version of a view whose save was refused', async () => {
    const { taskViews, store, outbox } = await openDeviceTaskViews();
    const { signal } = new AbortController();
    const created = await taskViews.createTaskView({ ...newView, operationId: viewId });
    const [creation] = outbox.readQueuedEntries();
    if (creation !== undefined) {
      outbox.removeEntry(creation);
    }
    await taskViews.renameTaskView({ id: viewId, name: 'Books' }, signal);
    const [rename] = outbox.readQueuedEntries();
    if (rename !== undefined) {
      outbox.refuseEntry(rename, 'invalid');
    }
    const other = { ...created, id: rentId, name: 'Bills' };

    store.replaceWithServerCopy({
      tasks: [],
      routines: [],
      taskViews: [created, other],
      playlists: [],
      blocks: [],
      playedTracks: [],
      labels: [],
      ownSounds: [],
      lastTaskRuns: [],
      history: [],
      announcementSettings: { announcesFreeTime: true },
      defaultSound: { sound: 'correct' },
      loadedAt: '2026-12-17T08:00:00.000Z',
    });

    const views = await taskViews.listTaskViews(signal);
    expect(views.map(view => view.name)).toEqual(['Books', 'Bills']);
  });
});
