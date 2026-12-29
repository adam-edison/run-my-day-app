import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('step runs in the background API', () => {
  it('creates a step with the setting off, saves it on for the only step, and keeps it when a save leaves it out', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Dishwasher' } });
    const { id } = create.body.json;
    const stepId = create.body.json.steps[0].id;
    const task = { id, due: null, repeat: null, title: 'Dishwasher', groups: [] };
    const runIt = { id: stepId, title: 'Run it', estimateSeconds: 5400, groupId: null };

    const turnOn = await client
      .post('/rpc/tasks/update')
      .send({ json: { ...task, steps: [{ ...runIt, runsInBackground: true }] } });
    const saveWithout = await client
      .post('/rpc/tasks/update')
      .send({ json: { ...task, steps: [{ ...runIt, title: 'Run the dishwasher' }] } });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect(create.body.json.steps[0].runsInBackground).toBe(false);
    expect([turnOn.status, saveWithout.status]).toEqual([200, 200]);
    expect(get.body.json.steps).toMatchObject([
      { title: 'Run the dishwasher', runsInBackground: true },
    ]);
  });

  it('records turning it on as a step edit in the activity log', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Wash' } });
    const { id } = create.body.json;
    const stepId = create.body.json.steps[0].id;

    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        due: null,
        repeat: null,
        title: 'Wash',
        groups: [],
        steps: [
          {
            id: stepId,
            title: 'Wash',
            estimateSeconds: 300,
            runsInBackground: true,
            groupId: null,
          },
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
      changes: { runsInBackground: { old: false, new: true } },
    });
  });
});
