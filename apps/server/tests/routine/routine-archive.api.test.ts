import { describe, expect, it } from 'vitest';

import { addRoutine, openRoutineApi, saveRoutine } from '../_fixtures/routine/routine-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('routine archive API', () => {
  it('archives and restores a routine, and records each change once', async () => {
    const client = openRoutineApi(userId);
    const id = await addRoutine(client, 'Cleaning routine');

    const archived = await client.post('/rpc/routines/archive').send({ json: { id } });
    const archivedAgain = await client.post('/rpc/routines/archive').send({ json: { id } });
    const get = await client.post('/rpc/routines/get').send({ json: { id } });
    const restored = await client.post('/rpc/routines/restore').send({ json: { id } });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect([archived.status, archivedAgain.status, get.status, restored.status]).toEqual([
      200, 200, 200, 200,
    ]);
    expect(archived.body.json).toMatchObject({ id, name: 'Cleaning routine', isArchived: true });
    expect(get.body.json).toMatchObject({ id, isArchived: true });
    expect(restored.body.json).toMatchObject({ id, isArchived: false });
    expect(list.body.json).toEqual([
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T10:00:00.000Z',
        itemType: 'routine',
        itemId: id,
        eventType: 'archived',
        changes: { isArchived: { old: false, new: true } },
      },
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T10:00:00.000Z',
        itemType: 'routine',
        itemId: id,
        eventType: 'restored',
        changes: { isArchived: { old: true, new: false } },
      },
    ]);
  });

  it('keeps the archived routine in the routine that holds it', async () => {
    const client = openRoutineApi(userId);
    const cleaning = await addRoutine(client, 'Cleaning routine');
    const morning = await addRoutine(client, 'Morning routine');
    await saveRoutine(client, {
      id: morning,
      name: 'Morning routine',
      entries: [{ routineId: cleaning }],
    });

    await client.post('/rpc/routines/archive').send({ json: { id: cleaning } });
    const get = await client.post('/rpc/routines/get').send({ json: { id: morning } });

    expect(get.body.json).toMatchObject({
      name: 'Morning routine',
      isArchived: false,
      entries: [{ routine: { id: cleaning, name: 'Cleaning routine', isArchived: true } }],
    });
  });

  it('refuses to archive or restore a routine that does not exist', async () => {
    const client = openRoutineApi(userId);
    const id = '7c2e9a41-3b6d-4f8e-a1c5-9d0b2e4f6a83';

    const archived = await client.post('/rpc/routines/archive').send({ json: { id } });
    const restored = await client.post('/rpc/routines/restore').send({ json: { id } });

    expect([archived.status, restored.status]).toEqual([404, 404]);
    expect(archived.body.json).toMatchObject({ code: 'NOT_FOUND' });
    expect(restored.body.json).toMatchObject({ code: 'NOT_FOUND' });
  });

  it('refuses to edit an archived routine and saves the edit once it is restored', async () => {
    const client = openRoutineApi(userId);
    const id = await addRoutine(client, 'Cleaning routine');
    const edit = { json: { id, name: 'Kitchen routine', entries: [] } };

    await client.post('/rpc/routines/archive').send({ json: { id } });
    const refused = await client.post('/rpc/routines/update').send(edit);
    const whileArchived = await client.post('/rpc/routines/get').send({ json: { id } });
    await client.post('/rpc/routines/restore').send({ json: { id } });
    const saved = await client.post('/rpc/routines/update').send(edit);

    expect(refused.status).toBe(423);
    expect(refused.body.json).toMatchObject({
      code: 'LOCKED',
      message: 'An archived routine cannot be edited until it is restored.',
    });
    expect(whileArchived.body.json).toMatchObject({ name: 'Cleaning routine', isArchived: true });
    expect(saved.status).toBe(200);
    expect(saved.body.json).toMatchObject({ name: 'Kitchen routine', isArchived: false });
  });
});
