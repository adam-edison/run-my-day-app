import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('routine API', () => {
  it('creates a routine with no entries and lists it', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client
      .post('/rpc/routines/create')
      .send({ json: { name: '  Morning routine  ' } });
    const list = await client.post('/rpc/routines/list').send({ json: {} });

    expect([create.status, list.status]).toEqual([200, 200]);
    expect(create.body.json).toEqual({
      id: expect.any(String),
      createdAt: expect.any(String),
      name: 'Morning routine',
      entries: [],
    });
    expect(list.body.json).toEqual([create.body.json]);
  });

  it('saves two task entries, reorders them, and reads the new order back', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const shower = await client.post('/rpc/tasks/create').send({ json: { title: 'Shower' } });
    const vitamins = await client.post('/rpc/tasks/create').send({ json: { title: 'Vitamins' } });
    const create = await client
      .post('/rpc/routines/create')
      .send({ json: { name: 'Morning routine' } });
    const { id } = create.body.json;
    const firstSave = await client.post('/rpc/routines/update').send({
      json: {
        id,
        name: 'Morning routine',
        entries: [
          { loopCount: 1, taskId: shower.body.json.id },
          { loopCount: 1, taskId: vitamins.body.json.id },
        ],
      },
    });
    const [showerEntry, vitaminsEntry] = firstSave.body.json.entries;
    const reorder = await client.post('/rpc/routines/update').send({
      json: {
        id,
        name: 'Morning routine',
        entries: [
          { id: vitaminsEntry.id, loopCount: 1, taskId: vitamins.body.json.id },
          { id: showerEntry.id, loopCount: 1, taskId: shower.body.json.id },
        ],
      },
    });
    const get = await client.post('/rpc/routines/get').send({ json: { id } });

    expect([firstSave.status, reorder.status, get.status]).toEqual([200, 200, 200]);
    expect(get.body.json).toEqual({
      ...create.body.json,
      entries: [
        { id: vitaminsEntry.id, loopCount: 1, task: vitamins.body.json },
        { id: showerEntry.id, loopCount: 1, task: shower.body.json },
      ],
    });
  });

  it('gives a new ID to an entry ID sent twice or taken from another routine', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const water = await client.post('/rpc/tasks/create').send({ json: { title: 'Drink water' } });
    const taskId = water.body.json.id;
    const morning = await client.post('/rpc/routines/create').send({ json: { name: 'Morning' } });
    const evening = await client.post('/rpc/routines/create').send({ json: { name: 'Evening' } });
    const morningSave = await client.post('/rpc/routines/update').send({
      json: { id: morning.body.json.id, name: 'Morning', entries: [{ loopCount: 1, taskId }] },
    });
    const [morningEntry] = morningSave.body.json.entries;
    const sameIdTwice = await client.post('/rpc/routines/update').send({
      json: {
        id: morning.body.json.id,
        name: 'Morning',
        entries: [
          { id: morningEntry.id, loopCount: 1, taskId },
          { id: morningEntry.id, loopCount: 1, taskId },
        ],
      },
    });
    const borrowedId = await client.post('/rpc/routines/update').send({
      json: {
        id: evening.body.json.id,
        name: 'Evening',
        entries: [{ id: morningEntry.id, loopCount: 1, taskId }],
      },
    });

    const sameIdTwiceIds = sameIdTwice.body.json.entries.map((entry: { id: string }) => entry.id);
    expect([sameIdTwice.status, borrowedId.status]).toEqual([200, 200]);
    expect(sameIdTwiceIds[0]).toBe(morningEntry.id);
    expect(sameIdTwiceIds[1]).not.toBe(morningEntry.id);
    expect(borrowedId.body.json.entries[0].id).not.toBe(morningEntry.id);
  });

  it('puts one task in two routines', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const water = await client.post('/rpc/tasks/create').send({ json: { title: 'Drink water' } });
    const taskId = water.body.json.id;
    const morning = await client.post('/rpc/routines/create').send({ json: { name: 'Morning' } });
    const evening = await client.post('/rpc/routines/create').send({ json: { name: 'Evening' } });
    await client.post('/rpc/routines/update').send({
      json: { id: morning.body.json.id, name: 'Morning', entries: [{ loopCount: 1, taskId }] },
    });
    await client.post('/rpc/routines/update').send({
      json: { id: evening.body.json.id, name: 'Evening', entries: [{ loopCount: 1, taskId }] },
    });
    const list = await client.post('/rpc/routines/list').send({ json: {} });

    const entryTitles = list.body.json.map(
      (routine: { name: string; entries: { task: { title: string } }[] }) => [
        routine.name,
        routine.entries.map(entry => entry.task.title),
      ]
    );
    expect(entryTitles).toEqual([
      ['Morning', ['Drink water']],
      ['Evening', ['Drink water']],
    ]);
  });

  it('refuses a routine name with only spaces', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/routines/create').send({ json: { name: '   ' } });
    const list = await client.post('/rpc/routines/list').send({ json: {} });

    expect([create.status, list.status]).toEqual([400, 200]);
    expect(list.body.json).toEqual([]);
  });

  it('refuses an entry for a task that does not exist and keeps the saved entries', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client
      .post('/rpc/routines/create')
      .send({ json: { name: 'Morning routine' } });
    const { id } = create.body.json;
    const update = await client.post('/rpc/routines/update').send({
      json: {
        id,
        name: 'Morning routine',
        entries: [{ loopCount: 1, taskId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f' }],
      },
    });
    const get = await client.post('/rpc/routines/get').send({ json: { id } });

    expect(update.status).toBe(409);
    expect(update.body.json.code).toBe('CONFLICT');
    expect(get.body.json.entries).toEqual([]);
  });

  it('answers not found for a missing routine', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const get = await client
      .post('/rpc/routines/get')
      .send({ json: { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f' } });

    expect(get.status).toBe(404);
    expect(get.body.json.code).toBe('NOT_FOUND');
  });
});
