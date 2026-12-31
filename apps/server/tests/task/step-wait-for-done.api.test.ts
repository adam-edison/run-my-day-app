import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('step wait for done API', () => {
  it('creates a step with wait for done on, saves it off, and refuses a value that is not true or false', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Gym' } });
    const { id } = create.body.json;
    const stepId = create.body.json.steps[0].id;
    const statuses: number[] = [];

    for (const waitForDone of [false, 'yes']) {
      const update = await client.post('/rpc/tasks/update').send({
        json: {
          id,
          due: null,
          repeat: null,
          title: 'Gym',
          groups: [],
          steps: [
            { id: stepId, title: 'Pack gym bag', estimateSeconds: 300, waitForDone, groupId: null },
          ],
        },
      });
      statuses.push(update.status);
    }
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect(create.body.json.steps[0].waitForDone).toBe(true);
    expect(statuses).toEqual([200, 400]);
    expect(get.body.json.steps[0].waitForDone).toBe(false);
  });

  it('keeps the saved setting of a step saved without one, and gives a new step wait for done on', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Gym' } });
    const { id } = create.body.json;
    const packId = create.body.json.steps[0].id;
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        due: null,
        repeat: null,
        title: 'Gym',
        groups: [],
        steps: [
          {
            id: packId,
            title: 'Pack gym bag',
            estimateSeconds: 300,
            waitForDone: false,
            groupId: null,
          },
        ],
      },
    });

    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        due: null,
        repeat: null,
        title: 'Gym',
        groups: [],
        steps: [
          { id: packId, title: 'Pack gym bag', estimateSeconds: 300, groupId: null },
          { title: 'Put on shoes', estimateSeconds: 60, groupId: null },
        ],
      },
    });

    expect(update.body.json.task.steps).toMatchObject([
      { id: packId, title: 'Pack gym bag', waitForDone: false },
      { title: 'Put on shoes', waitForDone: true, groupId: null },
    ]);
  });

  it('refuses turning off wait for done for a done step, and keeps it on', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Gym' } });
    const { id } = create.body.json;
    const packId = create.body.json.steps[0].id;
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        due: null,
        repeat: null,
        title: 'Gym',
        groups: [],
        steps: [
          { id: packId, title: 'Pack gym bag', estimateSeconds: 300, groupId: null },
          { title: 'Put on shoes', estimateSeconds: 60, groupId: null },
        ],
      },
    });
    await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId: packId, timeSpentSeconds: 435 } });
    const saved = await client.post('/rpc/tasks/get').send({ json: { id } });
    const shoesId = saved.body.json.steps[1].id;

    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        due: null,
        repeat: null,
        title: 'Gym',
        groups: [],
        steps: [
          {
            id: packId,
            title: 'Pack gym bag',
            estimateSeconds: 300,
            waitForDone: false,
            groupId: null,
          },
          { id: shoesId, title: 'Put on shoes', estimateSeconds: 60, groupId: null },
        ],
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect(update.status).toBe(409);
    expect(get.body.json.steps[0]).toMatchObject({ waitForDone: true, status: 'done' });
  });

  it('records turning off wait for done as a step edit in the activity log', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Gym' } });
    const { id } = create.body.json;
    const stepId = create.body.json.steps[0].id;

    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        due: null,
        repeat: null,
        title: 'Gym',
        groups: [],
        steps: [
          { id: stepId, title: 'Gym', estimateSeconds: 300, waitForDone: false, groupId: null },
        ],
      },
    });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(list.body.json).toContainEqual({
      id: expect.any(String),
      occurredAt: expect.any(String),
      itemType: 'step',
      itemId: stepId,
      eventType: 'edited',
      changes: { waitForDone: { old: true, new: false } },
    });
  });
});
