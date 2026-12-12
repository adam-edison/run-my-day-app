import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('routine API with looped entries', () => {
  it('loops Circuit routine 3 times inside Workout routine and reads both loop counts back', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const pushUps = await client.post('/rpc/tasks/create').send({ json: { title: 'Push-ups' } });
    const circuit = await client.post('/rpc/routines/create').send({ json: { name: 'Circuit' } });
    const workout = await client.post('/rpc/routines/create').send({ json: { name: 'Workout' } });
    const circuitSave = await client.post('/rpc/routines/update').send({
      json: {
        id: circuit.body.json.id,
        name: 'Circuit',
        entries: [{ loopCount: 2, taskId: pushUps.body.json.id }],
      },
    });
    const workoutSave = await client.post('/rpc/routines/update').send({
      json: {
        id: workout.body.json.id,
        name: 'Workout',
        entries: [{ loopCount: 3, routineId: circuit.body.json.id }],
      },
    });
    const get = await client.post('/rpc/routines/get').send({ json: { id: workout.body.json.id } });

    expect([circuitSave.status, workoutSave.status, get.status]).toEqual([200, 200, 200]);
    expect(get.body.json.entries).toEqual([
      {
        id: expect.any(String),
        loopCount: 3,
        routine: {
          ...circuit.body.json,
          entries: [{ id: expect.any(String), loopCount: 2, task: pushUps.body.json }],
        },
      },
    ]);
  });

  it('refuses a loop count of 0 and keeps the saved entries', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const pushUps = await client.post('/rpc/tasks/create').send({ json: { title: 'Push-ups' } });
    const circuit = await client.post('/rpc/routines/create').send({ json: { name: 'Circuit' } });
    const { id } = circuit.body.json;

    const update = await client.post('/rpc/routines/update').send({
      json: { id, name: 'Circuit', entries: [{ loopCount: 0, taskId: pushUps.body.json.id }] },
    });
    const get = await client.post('/rpc/routines/get').send({ json: { id } });

    expect(update.status).toBe(400);
    expect(get.body.json.entries).toEqual([]);
  });
});
