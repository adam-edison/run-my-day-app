import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('routine API with routines inside routines', () => {
  it('puts Cleaning routine inside Morning routine and Evening routine', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const wipe = await client.post('/rpc/tasks/create').send({ json: { title: 'Wipe counter' } });
    const cleaning = await client.post('/rpc/routines/create').send({ json: { name: 'Cleaning' } });
    const morning = await client.post('/rpc/routines/create').send({ json: { name: 'Morning' } });
    const evening = await client.post('/rpc/routines/create').send({ json: { name: 'Evening' } });
    const cleaningSave = await client.post('/rpc/routines/update').send({
      json: {
        id: cleaning.body.json.id,
        name: 'Cleaning',
        entries: [{ loopCount: 1, taskId: wipe.body.json.id }],
      },
    });
    const routineId = cleaning.body.json.id;
    await client.post('/rpc/routines/update').send({
      json: { id: morning.body.json.id, name: 'Morning', entries: [{ loopCount: 1, routineId }] },
    });
    await client.post('/rpc/routines/update').send({
      json: { id: evening.body.json.id, name: 'Evening', entries: [{ loopCount: 1, routineId }] },
    });
    const list = await client.post('/rpc/routines/list').send({ json: {} });

    expect(list.status).toBe(200);
    expect(list.body.json).toEqual([
      cleaningSave.body.json,
      {
        ...morning.body.json,
        entries: [{ id: expect.any(String), loopCount: 1, routine: cleaningSave.body.json }],
      },
      {
        ...evening.body.json,
        entries: [{ id: expect.any(String), loopCount: 1, routine: cleaningSave.body.json }],
      },
    ]);
  });

  it('refuses Morning routine inside itself and keeps the saved entries', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const morning = await client.post('/rpc/routines/create').send({ json: { name: 'Morning' } });
    const { id } = morning.body.json;
    const update = await client
      .post('/rpc/routines/update')
      .send({ json: { id, name: 'Morning', entries: [{ loopCount: 1, routineId: id }] } });
    const get = await client.post('/rpc/routines/get').send({ json: { id } });

    expect(update.status).toBe(409);
    expect(update.body.json).toMatchObject({
      code: 'ROUTINE_CONTAINS_ITSELF',
      message: 'Morning would contain itself: Morning → Morning.',
    });
    expect(get.body.json.entries).toEqual([]);
  });

  it('refuses Morning routine inside Cleaning routine while Cleaning is inside Morning', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const morning = await client.post('/rpc/routines/create').send({ json: { name: 'Morning' } });
    const cleaning = await client.post('/rpc/routines/create').send({ json: { name: 'Cleaning' } });
    await client.post('/rpc/routines/update').send({
      json: {
        id: morning.body.json.id,
        name: 'Morning',
        entries: [{ loopCount: 1, routineId: cleaning.body.json.id }],
      },
    });
    const update = await client.post('/rpc/routines/update').send({
      json: {
        id: cleaning.body.json.id,
        name: 'Cleaning',
        entries: [{ loopCount: 1, routineId: morning.body.json.id }],
      },
    });
    const get = await client
      .post('/rpc/routines/get')
      .send({ json: { id: cleaning.body.json.id } });

    expect(update.status).toBe(409);
    expect(update.body.json).toMatchObject({
      code: 'ROUTINE_CONTAINS_ITSELF',
      message: 'Cleaning would contain itself: Cleaning → Morning → Cleaning.',
    });
    expect(get.body.json.entries).toEqual([]);
  });

  it('refuses an entry for a routine that does not exist', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const morning = await client.post('/rpc/routines/create').send({ json: { name: 'Morning' } });
    const update = await client.post('/rpc/routines/update').send({
      json: {
        id: morning.body.json.id,
        name: 'Morning',
        entries: [{ loopCount: 1, routineId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f' }],
      },
    });

    expect(update.status).toBe(409);
    expect(update.body.json.code).toBe('CONFLICT');
  });
});
