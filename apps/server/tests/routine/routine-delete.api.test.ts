import { describe, expect, it } from 'vitest';

import { addRoutine, openRoutineApi, saveRoutine } from '../_fixtures/routine/routine-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('routine delete API', () => {
  it('deletes a routine and finds it gone', async () => {
    const client = openRoutineApi(userId);
    const id = await addRoutine(client, 'Cleaning routine');

    const deleted = await client.post('/rpc/routines/delete').send({ json: { id } });
    const get = await client.post('/rpc/routines/get').send({ json: { id } });
    const list = await client.post('/rpc/routines/list').send({ json: {} });

    expect([deleted.status, get.status]).toEqual([200, 404]);
    expect(deleted.body.json).toEqual({});
    expect(list.body.json).toEqual([]);
  });

  it('removes the deleted routine from the routine that holds it', async () => {
    const client = openRoutineApi(userId);
    const cleaning = await addRoutine(client, 'Cleaning routine');
    const morning = await addRoutine(client, 'Morning routine');
    await saveRoutine(client, {
      id: morning,
      name: 'Morning routine',
      entries: [{ routineId: cleaning }],
    });

    await client.post('/rpc/routines/delete').send({ json: { id: cleaning } });
    const get = await client.post('/rpc/routines/get').send({ json: { id: morning } });

    expect(get.body.json).toMatchObject({ name: 'Morning routine', entries: [] });
  });

  it('refuses to delete a routine that does not exist', async () => {
    const client = openRoutineApi(userId);
    const id = '7c2e9a41-3b6d-4f8e-a1c5-9d0b2e4f6a83';

    const deleted = await client.post('/rpc/routines/delete').send({ json: { id } });

    expect(deleted.status).toBe(404);
    expect(deleted.body.json).toMatchObject({ code: 'NOT_FOUND' });
  });
});
