import { describe, expect, it } from 'vitest';

import {
  addRoutine,
  addTaskWithEstimate,
  openRoutineApi,
  saveRoutine,
} from '../_fixtures/routine/routine-api';

const userId = '6a1f4c82-9d3b-4e7a-8c5f-2b0e7d9a1c36';

describe('task views inside routines through the API', () => {
  it('saves a task view between two tasks and reads it back with its filter, sort, and limit', async () => {
    const client = openRoutineApi(userId);
    const shower = await addTaskWithEstimate(client, 'Shower', 600);
    const vitamins = await addTaskWithEstimate(client, 'Vitamins', 60);
    const create = await client.post('/rpc/taskViews/create').send({
      json: {
        name: 'Quick chores',
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [{ property: 'due', direction: 'ascending' }],
        limit: { unit: 'minutes', count: 25 },
      },
    });
    const id = await addRoutine(client, 'Morning routine');

    const entries = [{ taskId: shower }, { taskViewId: create.body.json.id }, { taskId: vitamins }];
    const saved = await saveRoutine(client, { id, name: 'Morning routine', entries });
    const get = await client.post('/rpc/routines/get').send({ json: { id } });

    expect(saved.status).toBe(200);
    expect(get.body.json.entries).toEqual([
      { id: expect.any(String), task: expect.objectContaining({ title: 'Shower' }) },
      {
        id: expect.any(String),
        view: {
          id: create.body.json.id,
          createdAt: create.body.json.createdAt,
          name: 'Quick chores',
          filter: { type: 'group', match: 'all', conditions: [] },
          sorts: [{ property: 'due', direction: 'ascending' }],
          manualOrder: [],
          limit: { unit: 'minutes', count: 25 },
        },
      },
      { id: expect.any(String), task: expect.objectContaining({ title: 'Vitamins' }) },
    ]);
  });

  it('shows the new name and limit of a task view in the routine that has it', async () => {
    const client = openRoutineApi(userId);
    const create = await client.post('/rpc/taskViews/create').send({ json: { name: 'Chores' } });
    const viewId = create.body.json.id;
    const id = await addRoutine(client, 'Morning routine');
    const entries = [{ taskViewId: viewId }];
    await saveRoutine(client, { id, name: 'Morning routine', entries });

    await client.post('/rpc/taskViews/rename').send({ json: { id: viewId, name: 'Quick chores' } });
    await client.post('/rpc/taskViews/update').send({
      json: {
        id: viewId,
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [],
        limit: { unit: 'tasks', count: 2 },
      },
    });
    const get = await client.post('/rpc/routines/get').send({ json: { id } });

    expect(get.body.json.entries).toMatchObject([
      { view: { name: 'Quick chores', limit: { unit: 'tasks', count: 2 } } },
    ]);
  });

  it('refuses an entry whose task view does not exist', async () => {
    const client = openRoutineApi(userId);
    const id = await addRoutine(client, 'Morning routine');

    const entries = [{ taskViewId: '4b8d2f6a-1c3e-4a5b-9d7f-0e2c4a6b8d1f' }];
    const refused = await saveRoutine(client, { id, name: 'Morning routine', entries });
    const get = await client.post('/rpc/routines/get').send({ json: { id } });

    expect(refused.status).toBe(409);
    expect(refused.body.json).toMatchObject({ code: 'CONFLICT' });
    expect(get.body.json.entries).toEqual([]);
  });

  it('refuses an entry that names both a task and a task view', async () => {
    const client = openRoutineApi(userId);
    const shower = await addTaskWithEstimate(client, 'Shower', 600);
    const create = await client.post('/rpc/taskViews/create').send({ json: { name: 'Chores' } });
    const id = await addRoutine(client, 'Morning routine');

    const entries = [{ taskId: shower, taskViewId: create.body.json.id }];
    const refused = await saveRoutine(client, { id, name: 'Morning routine', entries });
    const get = await client.post('/rpc/routines/get').send({ json: { id } });

    expect(refused.status).toBe(400);
    expect(get.body.json.entries).toEqual([]);
  });

  it('refuses the built-in view Recently Added, which has no saved ID', async () => {
    const client = openRoutineApi(userId);
    const id = await addRoutine(client, 'Morning routine');

    const entries = [{ taskViewId: 'recentlyAdded' }];
    const refused = await saveRoutine(client, { id, name: 'Morning routine', entries });

    expect(refused.status).toBe(400);
  });
});
