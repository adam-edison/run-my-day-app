import { describe, expect, it } from 'vitest';

import {
  addRoutine,
  addTaskWithEstimate,
  openRoutineApi,
  saveRoutine,
} from '../_fixtures/routine/routine-api';

const userId = '8e3b5c71-2d4a-4f6e-9b1c-7a0d3e5f2c48';

describe('task length limit API', () => {
  it('saves the Road trip task at 24 hours and refuses 9 loops of Rest, keeping 8 loops', async () => {
    const client = openRoutineApi(userId);
    const id = await addTaskWithEstimate(client, 'Road trip', 72_000);
    const statuses: number[] = [];
    const bodies: unknown[] = [];

    for (const loopCount of [8, 9]) {
      const steps = [
        { title: 'Drive', estimateSeconds: 72_000, groupId: null },
        { title: 'Rest', estimateSeconds: 1800, loopCount, groupId: null },
      ];
      const update = await client.post('/rpc/tasks/update').send({
        json: { id, title: 'Road trip', steps, due: null, repeat: null, editEventId: null },
      });
      statuses.push(update.status);
      bodies.push(update.body.json);
    }
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });
    const rest = get.body.json.steps[1];

    expect(statuses).toEqual([200, 422]);
    expect(bodies[1]).toMatchObject({
      code: 'TASK_TOO_LONG',
      message: 'A task can be at most 24 hours.',
    });
    expect(rest).toMatchObject({ title: 'Rest', loopCount: 8 });
  });

  it('refuses a task save that pushes Evening routine past 24 hours, keeping the task', async () => {
    const client = openRoutineApi(userId);
    const read = await addTaskWithEstimate(client, 'Read', 79_200);
    const dishes = await addTaskWithEstimate(client, 'Dishes', 3600);
    const reading = await addRoutine(client, 'Reading routine');
    const evening = await addRoutine(client, 'Evening routine');
    await saveRoutine(client, {
      id: reading,
      name: 'Reading routine',
      entries: [{ taskId: read }],
    });
    const entries = [{ taskId: dishes }, { routineId: reading }];
    await saveRoutine(client, { id: evening, name: 'Evening routine', entries });

    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id: read,
        title: 'Read',
        groups: [],
        steps: [{ title: 'Read', estimateSeconds: 82_801, groupId: null }],
        due: null,
        repeat: null,
        editEventId: null,
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id: read } });

    expect(update.status).toBe(422);
    expect(update.body.json).toMatchObject({
      code: 'ROUTINE_TOO_LONG',
      message: 'Evening routine would be longer than 24 hours.',
      data: { routineNames: ['Evening routine'] },
    });
    expect(get.body.json.steps[0].estimateSeconds).toBe(79_200);
  });
});
