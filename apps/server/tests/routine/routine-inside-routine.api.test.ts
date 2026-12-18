import { describe, expect, it } from 'vitest';

import {
  addTaskWithEstimate,
  addRoutine,
  openRoutineApi,
  saveRoutine,
} from '../_fixtures/routine/routine-api';

const userId = '2f6e1c3a-7b4d-4e9f-8a2c-5d1b0e3f7a64';

describe('routines inside routines through the API', () => {
  it('saves a routine inside a routine and reads it back with its own entries', async () => {
    const client = openRoutineApi(userId);
    const wipe = await addTaskWithEstimate(client, 'Wipe counter', 300);
    const shower = await addTaskWithEstimate(client, 'Shower', 600);
    const cleaning = await addRoutine(client, 'Cleaning routine');
    const morning = await addRoutine(client, 'Morning routine');
    const cleaningEntries = [{ taskId: wipe }];
    await saveRoutine(client, { id: cleaning, name: 'Cleaning routine', entries: cleaningEntries });

    const entries = [{ taskId: shower }, { routineId: cleaning }];
    const saved = await saveRoutine(client, { id: morning, name: 'Morning routine', entries });
    const get = await client.post('/rpc/routines/get').send({ json: { id: morning } });

    expect(saved.status).toBe(200);
    expect(get.body.json.entries).toEqual([
      { id: expect.any(String), task: expect.objectContaining({ title: 'Shower' }) },
      {
        id: expect.any(String),
        routine: expect.objectContaining({
          id: cleaning,
          name: 'Cleaning routine',
          entries: [
            { id: expect.any(String), task: expect.objectContaining({ title: 'Wipe counter' }) },
          ],
        }),
      },
    ]);
  });

  it('keeps one routine inside two routines and reads it back in both', async () => {
    const client = openRoutineApi(userId);
    const cleaning = await addRoutine(client, 'Cleaning routine');
    const morning = await addRoutine(client, 'Morning routine');
    const evening = await addRoutine(client, 'Evening routine');
    const entries = [{ routineId: cleaning }];

    await saveRoutine(client, { id: morning, name: 'Morning routine', entries });
    await saveRoutine(client, { id: evening, name: 'Evening routine', entries });
    const list = await client.post('/rpc/routines/list').send({ json: {} });
    const innerNames = list.body.json.map(
      (routine: { name: string; entries: { routine: { name: string } }[] }) => ({
        name: routine.name,
        inner: routine.entries.map(entry => entry.routine.name),
      })
    );

    expect(innerNames).toEqual([
      { name: 'Cleaning routine', inner: [] },
      { name: 'Morning routine', inner: ['Cleaning routine'] },
      { name: 'Evening routine', inner: ['Cleaning routine'] },
    ]);
  });

  it('refuses a routine that contains itself directly and keeps its saved entries', async () => {
    const client = openRoutineApi(userId);
    const wipe = await addTaskWithEstimate(client, 'Wipe counter', 300);
    const cleaning = await addRoutine(client, 'Cleaning routine');
    const name = 'Cleaning routine';
    await saveRoutine(client, { id: cleaning, name, entries: [{ taskId: wipe }] });

    const entries = [{ taskId: wipe }, { routineId: cleaning }];
    const refused = await saveRoutine(client, { id: cleaning, name, entries });
    const get = await client.post('/rpc/routines/get').send({ json: { id: cleaning } });

    expect(refused.status).toBe(422);
    expect(refused.body.json).toMatchObject({
      code: 'CONTAINS_ITSELF',
      message: 'A routine cannot contain itself',
    });
    expect(get.body.json.entries).toHaveLength(1);
  });

  it('refuses a routine that contains itself through another routine', async () => {
    const client = openRoutineApi(userId);
    const cleaning = await addRoutine(client, 'Cleaning routine');
    const morning = await addRoutine(client, 'Morning routine');
    const morningEntries = [{ routineId: cleaning }];
    await saveRoutine(client, { id: morning, name: 'Morning routine', entries: morningEntries });

    const entries = [{ routineId: morning }];
    const refused = await saveRoutine(client, { id: cleaning, name: 'Cleaning routine', entries });

    expect(refused.status).toBe(422);
    expect(refused.body.json).toMatchObject({
      code: 'CONTAINS_ITSELF',
      message: 'A routine cannot contain itself',
    });
  });

  it('refuses a routine that passes 24 hours through the routine inside it', async () => {
    const client = openRoutineApi(userId);
    const longWork = await addTaskWithEstimate(client, 'Long work', 23 * 3600);
    const read = await addTaskWithEstimate(client, 'Read', 2 * 3600);
    const short = await addRoutine(client, 'Short routine');
    const long = await addRoutine(client, 'Long routine');
    await saveRoutine(client, { id: short, name: 'Short routine', entries: [{ taskId: read }] });

    const entries = [{ taskId: longWork }, { routineId: short }];
    const refused = await saveRoutine(client, { id: long, name: 'Long routine', entries });

    expect(refused.status).toBe(422);
    expect(refused.body.json).toMatchObject({
      code: 'UNPROCESSABLE_CONTENT',
      message: 'A routine can be at most 24 hours.',
    });
  });

  it('refuses an inner routine save that would make a routine holding it longer than 24 hours', async () => {
    const client = openRoutineApi(userId);
    const longWork = await addTaskWithEstimate(client, 'Long work', 23 * 3600);
    const tidy = await addTaskWithEstimate(client, 'Tidy desk', 1800);
    const read = await addTaskWithEstimate(client, 'Read', 3600);
    const short = await addRoutine(client, 'Short routine');
    const long = await addRoutine(client, 'Long routine');
    const longEntries = [{ taskId: longWork }, { routineId: short }];
    await saveRoutine(client, { id: short, name: 'Short routine', entries: [{ taskId: tidy }] });
    await saveRoutine(client, { id: long, name: 'Long routine', entries: longEntries });

    const entries = [{ taskId: tidy }, { taskId: read }];
    const refused = await saveRoutine(client, { id: short, name: 'Short routine', entries });
    const get = await client.post('/rpc/routines/get').send({ json: { id: short } });

    expect(refused.status).toBe(422);
    expect(refused.body.json.message).toBe('Long routine would be longer than 24 hours.');
    expect(get.body.json.entries).toHaveLength(1);
  });

  it('refuses an entry whose routine does not exist', async () => {
    const client = openRoutineApi(userId);
    const morning = await addRoutine(client, 'Morning routine');

    const entries = [{ routineId: '4b8d2f6a-1c3e-4a5b-9d7f-0e2c4a6b8d1f' }];
    const refused = await saveRoutine(client, { id: morning, name: 'Morning routine', entries });

    expect(refused.status).toBe(409);
    expect(refused.body.json).toMatchObject({ code: 'CONFLICT' });
  });

  it('refuses a routine inside an included routine', async () => {
    const client = openRoutineApi(userId);
    const kitchen = await addRoutine(client, 'Kitchen routine');
    const cleaning = await addRoutine(client, 'Cleaning routine');
    const morning = await addRoutine(client, 'Morning routine');
    const morningEntries = [{ routineId: cleaning }];
    const saved = await saveRoutine(client, {
      id: morning,
      name: 'Morning routine',
      entries: morningEntries,
    });

    const cleaningEntries = [{ routineId: kitchen }];
    const refused = await saveRoutine(client, {
      id: cleaning,
      name: 'Cleaning routine',
      entries: cleaningEntries,
    });
    const get = await client.post('/rpc/routines/get').send({ json: { id: cleaning } });

    expect([saved.status, refused.status]).toEqual([200, 422]);
    expect(refused.body.json).toMatchObject({
      code: 'TOO_DEEP',
      message: 'An included routine cannot include another routine',
    });
    expect(get.body.json.entries).toEqual([]);
  });

  it('refuses a routine that includes a routine holding another routine', async () => {
    const client = openRoutineApi(userId);
    const cleaning = await addRoutine(client, 'Cleaning routine');
    const morning = await addRoutine(client, 'Morning routine');
    const day = await addRoutine(client, 'Day routine');
    const morningEntries = [{ routineId: cleaning }];
    await saveRoutine(client, { id: morning, name: 'Morning routine', entries: morningEntries });

    const dayEntries = [{ routineId: morning }];
    const refused = await saveRoutine(client, {
      id: day,
      name: 'Day routine',
      entries: dayEntries,
    });
    const get = await client.post('/rpc/routines/get').send({ json: { id: day } });

    expect(refused.status).toBe(422);
    expect(refused.body.json).toMatchObject({
      code: 'TOO_DEEP',
      message: 'An included routine cannot include another routine',
    });
    expect(get.body.json.entries).toEqual([]);
  });
});
