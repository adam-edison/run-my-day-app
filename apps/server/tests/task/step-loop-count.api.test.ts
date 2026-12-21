import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('step loop count API', () => {
  it('saves 999 loops and refuses 0, 1000, and 2.5 loops, keeping 999', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Push-ups' } });
    const { id } = create.body.json;
    const stepId = create.body.json.steps[0].id;
    const statuses: number[] = [];

    for (const loopCount of [999, 0, 1000, 2.5]) {
      const update = await client.post('/rpc/tasks/update').send({
        json: {
          id,
          due: null,
          repeat: null,
          title: 'Push-ups',
          groups: [],
          steps: [
            { id: stepId, title: '10 push-ups', estimateSeconds: 60, loopCount, groupId: null },
          ],
        },
      });
      statuses.push(update.status);
    }
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect(create.body.json.steps[0].loopCount).toBe(1);
    expect(statuses).toEqual([200, 400, 400, 400]);
    expect(get.body.json.steps[0].loopCount).toBe(999);
  });

  it('keeps the saved loop count of a step saved without one, and gives a new step 1 loop', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Workout' } });
    const { id } = create.body.json;
    const plankId = create.body.json.steps[0].id;
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        due: null,
        repeat: null,
        title: 'Workout',
        groups: [],
        steps: [{ id: plankId, title: 'Plank', estimateSeconds: 60, loopCount: 3, groupId: null }],
      },
    });

    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        due: null,
        repeat: null,
        title: 'Workout',
        groups: [],
        steps: [
          { id: plankId, title: 'Side plank', estimateSeconds: 60, groupId: null },
          { title: 'Rest', estimateSeconds: 30, groupId: null },
        ],
      },
    });

    expect(update.body.json.task.steps).toMatchObject([
      { id: plankId, title: 'Side plank', loopCount: 3 },
      { title: 'Rest', loopCount: 1 },
    ]);
  });

  it('refuses a new loop count for a done step, and keeps its loop count', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Core' } });
    const { id } = create.body.json;
    const plankId = create.body.json.steps[0].id;
    const restId = '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7';
    const steps = [
      { id: plankId, title: 'Plank', estimateSeconds: 60, loopCount: 3, groupId: null },
      { id: restId, title: 'Rest', estimateSeconds: 30, loopCount: 1, groupId: null },
    ];
    await client
      .post('/rpc/tasks/update')
      .send({ json: { id, due: null, repeat: null, title: 'Core', steps } });
    for (const timeSpentSeconds of [60, 60, 60]) {
      await client
        .post('/rpc/tasks/markStepDone')
        .send({ json: { id, stepId: plankId, timeSpentSeconds } });
    }

    const changed = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        due: null,
        repeat: null,
        title: 'Core',
        groups: [],
        steps: [{ ...steps[0], loopCount: 4 }, steps[1]],
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect(changed.status).toBe(409);
    expect(get.body.json.steps[0]).toMatchObject({ loopCount: 3, status: 'done' });
  });

  it('records a new loop count as a step edit in the activity log', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Plank' } });
    const { id } = create.body.json;
    const stepId = create.body.json.steps[0].id;

    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        due: null,
        repeat: null,
        title: 'Plank',
        groups: [],
        steps: [{ id: stepId, title: 'Plank', estimateSeconds: 300, loopCount: 3, groupId: null }],
      },
    });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(list.body.json).toContainEqual({
      id: expect.any(String),
      occurredAt: expect.any(String),
      itemType: 'step',
      itemId: stepId,
      eventType: 'edited',
      changes: { loopCount: { old: 1, new: 3 } },
    });
  });
});
