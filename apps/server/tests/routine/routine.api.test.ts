import { describe, expect, it } from 'vitest';

import { toEntryTitles, toRoutineTaskTitles } from '../_fixtures/routine/routine-api';
import { openTaskApi } from '../_fixtures/task/task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('routine API', () => {
  it('creates a routine with no entries and lists it', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client
      .post('/rpc/routines/create')
      .send({ json: { name: '  Morning routine  ' } });
    const list = await client.post('/rpc/routines/list').send({ json: {} });

    expect(create.status).toBe(200);
    expect(create.body.json).toEqual({
      id: expect.any(String),
      createdAt: expect.any(String),
      name: 'Morning routine',
      entries: [],
    });
    expect({ status: list.status, routines: list.body.json }).toEqual({
      status: 200,
      routines: [create.body.json],
    });
  });

  it('refuses an empty name and leaves the list empty', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/routines/create').send({ json: { name: '   ' } });
    const list = await client.post('/rpc/routines/list').send({ json: {} });

    expect(create.status).toBe(400);
    expect(list.body.json).toEqual([]);
  });

  it('saves two task entries, reorders them, and reads the new order back', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const shower = await client.post('/rpc/tasks/create').send({ json: { title: 'Shower' } });
    const vitamins = await client.post('/rpc/tasks/create').send({ json: { title: 'Vitamins' } });
    const create = await client
      .post('/rpc/routines/create')
      .send({ json: { name: 'Morning routine' } });
    const { id } = create.body.json;
    const showerId = shower.body.json.id;
    const vitaminsId = vitamins.body.json.id;

    const added = await client.post('/rpc/routines/update').send({
      json: {
        id,
        name: 'Morning routine',
        entries: [{ taskId: showerId }, { taskId: vitaminsId }],
      },
    });
    const reordered = await client.post('/rpc/routines/update').send({
      json: {
        id,
        name: 'Morning routine',
        entries: [{ taskId: vitaminsId }, { taskId: showerId }],
      },
    });
    const get = await client.post('/rpc/routines/get').send({ json: { id } });

    expect([added.status, reordered.status, get.status]).toEqual([200, 200, 200]);
    expect(toEntryTitles(added.body.json)).toEqual(['Shower', 'Vitamins']);
    expect(get.body.json).toEqual({
      id,
      createdAt: create.body.json.createdAt,
      name: 'Morning routine',
      entries: [
        { id: expect.any(String), task: vitamins.body.json },
        { id: expect.any(String), task: shower.body.json },
      ],
    });
  });

  it('keeps one task as an entry of two routines and twice in one routine', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const vitamins = await client.post('/rpc/tasks/create').send({ json: { title: 'Vitamins' } });
    const taskId = vitamins.body.json.id;
    const morning = await client
      .post('/rpc/routines/create')
      .send({ json: { name: 'Morning routine' } });
    const evening = await client
      .post('/rpc/routines/create')
      .send({ json: { name: 'Evening routine' } });

    await client.post('/rpc/routines/update').send({
      json: {
        id: morning.body.json.id,
        name: 'Morning routine',
        entries: [{ taskId }, { taskId }],
      },
    });
    await client.post('/rpc/routines/update').send({
      json: { id: evening.body.json.id, name: 'Evening routine', entries: [{ taskId }] },
    });
    const list = await client.post('/rpc/routines/list').send({ json: {} });

    expect(toRoutineTaskTitles(list.body.json)).toEqual([
      { name: 'Morning routine', tasks: ['Vitamins', 'Vitamins'] },
      { name: 'Evening routine', tasks: ['Vitamins'] },
    ]);
  });

  it('refuses an entry whose task does not exist and keeps the saved entries', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const shower = await client.post('/rpc/tasks/create').send({ json: { title: 'Shower' } });
    const create = await client
      .post('/rpc/routines/create')
      .send({ json: { name: 'Morning routine' } });
    const { id } = create.body.json;
    const showerEntry = { taskId: shower.body.json.id };
    await client
      .post('/rpc/routines/update')
      .send({ json: { id, name: 'Morning routine', entries: [showerEntry] } });

    const refused = await client.post('/rpc/routines/update').send({
      json: {
        id,
        name: 'Morning routine',
        entries: [showerEntry, { taskId: '0b0f3c1e-5d7a-4c8e-9f2b-6a1d4e7c9b30' }],
      },
    });
    const get = await client.post('/rpc/routines/get').send({ json: { id } });

    expect(refused.status).toBe(409);
    expect(refused.body.json).toMatchObject({ code: 'CONFLICT' });
    expect(toEntryTitles(get.body.json)).toEqual(['Shower']);
  });

  it('refuses a save that makes the routine longer than 24 hours', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const sleep = await client.post('/rpc/tasks/create').send({ json: { title: 'Sleep' } });
    const longSleep = await client.post('/rpc/tasks/update').send({
      json: {
        id: sleep.body.json.id,
        title: 'Sleep',
        steps: [{ title: 'Sleep', estimateSeconds: 86_400 }],
        due: null,
        repeat: null,
        editEventId: null,
      },
    });
    const vitamins = await client.post('/rpc/tasks/create').send({ json: { title: 'Vitamins' } });
    const create = await client.post('/rpc/routines/create').send({ json: { name: 'Day' } });
    const { id } = create.body.json;

    const fullDay = await client.post('/rpc/routines/update').send({
      json: { id, name: 'Day', entries: [{ taskId: sleep.body.json.id }] },
    });
    const refused = await client.post('/rpc/routines/update').send({
      json: {
        id,
        name: 'Day',
        entries: [{ taskId: sleep.body.json.id }, { taskId: vitamins.body.json.id }],
      },
    });
    const get = await client.post('/rpc/routines/get').send({ json: { id } });

    expect([longSleep.status, fullDay.status, refused.status]).toEqual([200, 200, 422]);
    expect(refused.body.json).toMatchObject({ code: 'UNPROCESSABLE_CONTENT' });
    expect(toEntryTitles(get.body.json)).toEqual(['Sleep']);
  });

  it('drops the entries of a deleted task', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const shower = await client.post('/rpc/tasks/create').send({ json: { title: 'Shower' } });
    const vitamins = await client.post('/rpc/tasks/create').send({ json: { title: 'Vitamins' } });
    const create = await client
      .post('/rpc/routines/create')
      .send({ json: { name: 'Morning routine' } });
    const { id } = create.body.json;
    await client.post('/rpc/routines/update').send({
      json: {
        id,
        name: 'Morning routine',
        entries: [{ taskId: shower.body.json.id }, { taskId: vitamins.body.json.id }],
      },
    });

    await client.post('/rpc/tasks/delete').send({ json: { id: shower.body.json.id } });
    const get = await client.post('/rpc/routines/get').send({ json: { id } });

    expect(toEntryTitles(get.body.json)).toEqual(['Vitamins']);
  });

  it('refuses to get or save a routine that does not exist', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const id = '7c2e9a41-3b6d-4f8e-a1c5-9d0b2e4f6a83';

    const get = await client.post('/rpc/routines/get').send({ json: { id } });
    const update = await client
      .post('/rpc/routines/update')
      .send({ json: { id, name: 'Morning routine', entries: [] } });

    expect([get.status, update.status]).toEqual([404, 404]);
  });
});
