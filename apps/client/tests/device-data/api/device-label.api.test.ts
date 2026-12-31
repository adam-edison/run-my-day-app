import type { Label } from '@run-my-day/core/label';
import type { Task } from '@run-my-day/core/task';
import type { TaskView } from '@run-my-day/core/task-view';
import { describe, expect, it } from 'vitest';

import { openDeviceLabels } from '../../_fixtures/device-data/device-labels';

const homeId = 'c1b2c3d4-0000-4000-8000-000000000001';
const gardenId = 'c1b2c3d4-0000-4000-8000-000000000002';
const callsId = 'c1b2c3d4-0000-4000-8000-000000000003';
const tagFields = {
  kind: 'tag' as const,
  createdAt: '2026-12-01T15:00:00.000Z',
  color: 'red' as const,
  parentId: null,
};
const home: Label = { ...tagFields, id: homeId, name: 'Home' };
const garden: Label = { ...tagFields, id: gardenId, name: 'Garden', parentId: homeId };
const calls: Label = { ...tagFields, id: callsId, name: 'Calls' };

describe('device categories and tags on SQLite', () => {
  it('saves a new tag on the device with a trimmed name, and queues its creation', async () => {
    const { client, outbox, queueChange } = await openDeviceLabels({ labels: [home] });
    const { signal } = new AbortController();
    const input = { kind: 'tag' as const, name: ' Calls ', color: 'blue' as const, parentId: null };

    const created = await client.createLabel(input, signal);

    const id = created.type === 'saved' ? created.label.id : '';
    const createdAt = '2026-12-28T08:00:00.000Z';
    const saved = { ...input, id, createdAt, name: 'Calls' };
    expect(created).toEqual({ type: 'saved', label: saved });
    await expect(client.listLabels(signal)).resolves.toEqual([home, saved]);
    expect(outbox.readQueuedEntries()).toEqual([
      {
        id,
        change: { type: 'createLabel', request: { ...input, name: 'Calls', operationId: id } },
      },
    ]);
    expect(queueChange).toHaveBeenCalledTimes(1);
  });

  it('refuses a name without text, a name that is taken, and a tag inside itself, and saves nothing', async () => {
    const { client, outbox } = await openDeviceLabels({ labels: [home, garden] });
    const { signal } = new AbortController();
    const input = { kind: 'tag' as const, color: 'blue' as const, parentId: null };
    const move = { id: homeId, parentId: gardenId, afterId: null };

    const blank = await client.createLabel({ ...input, name: '  ' }, signal);
    const taken = await client.createLabel({ ...input, name: 'home' }, signal);
    const inside = await client.moveLabel(move, signal);

    expect(blank).toEqual({ type: 'rejected', rejection: 'invalidName' });
    expect(taken).toEqual({ type: 'rejected', rejection: 'nameTaken' });
    expect(inside).toEqual({ type: 'rejected', rejection: 'insideItself' });
    expect(outbox.readQueuedEntries()).toEqual([]);
    await expect(client.listLabels(signal)).resolves.toEqual([home, garden]);
  });

  it('keeps a new order after the tags are read again', async () => {
    const { client } = await openDeviceLabels({ labels: [home, calls] });
    const { signal } = new AbortController();

    await client.moveLabel({ id: callsId, parentId: null, afterId: null }, signal);

    await expect(client.listLabels(signal)).resolves.toEqual([calls, home]);
  });

  it('removes a deleted tag from its task and from a task view, and moves its nested tag up', async () => {
    const task: Task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Water plants',
      status: 'done',
      priority: 'none',
      categoryId: null,
      tagIds: [homeId, gardenId],
      notes: '',
      groups: [],
      steps: [],
      due: null,
      repeat: null,
    };
    const view: TaskView = {
      id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Errands',
      filter: {
        type: 'group',
        match: 'all',
        conditions: [
          { type: 'condition', property: 'tags', operator: 'isAnyOf', value: [homeId] },
          { type: 'condition', property: 'status', operator: 'is', value: 'ready' },
        ],
      },
      sorts: [],
      manualOrder: [],
      limit: null,
    };
    const { client, store } = await openDeviceLabels({
      labels: [home, garden],
      tasks: [task],
      taskViews: [view],
    });
    const { signal } = new AbortController();

    const deleted = await client.deleteLabel({ id: homeId }, signal);

    expect(deleted).toEqual({ type: 'deleted' });
    await expect(client.listLabels(signal)).resolves.toEqual([{ ...garden, parentId: null }]);
    expect(store.readTask(task.id)?.tagIds).toEqual([gardenId]);
    expect(store.readTaskViews()[0]?.filter.conditions).toEqual([
      { type: 'condition', property: 'status', operator: 'is', value: 'ready' },
    ]);
  });
});
