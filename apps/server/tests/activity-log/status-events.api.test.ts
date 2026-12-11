import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('status events in the activity log API', () => {
  it('lists a status change, then a step marked done with its time and the task done', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-12-10T15:00:00.000Z')
    ).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Buy stamps' } });
    const { id, steps } = create.body.json;
    const stepRequests = [{ id: steps[0].id, title: 'Buy stamps', estimateSeconds: 300 }];
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Buy stamps',
        status: 'started',
        steps: stepRequests,
        due: null,
        repeat: null,
        deviceTimeZone: 'America/New_York',
      },
    });
    const marked = await client.post('/rpc/tasks/markStepDone').send({
      json: {
        id,
        stepId: steps[0].id,
        timeSpentSeconds: 2100,
        deviceTimeZone: 'America/New_York',
      },
    });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect([create.status, update.status, marked.status, list.status]).toEqual([
      200, 200, 200, 200,
    ]);
    expect(list.body.json.slice(1)).toEqual([
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T15:00:00.000Z',
        itemType: 'task',
        itemId: id,
        eventType: 'statusChanged',
        changes: { status: { old: 'ready', new: 'started' } },
      },
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T15:00:00.000Z',
        itemType: 'step',
        itemId: steps[0].id,
        eventType: 'statusChanged',
        changes: {
          status: { old: 'ready', new: 'done' },
          timeSpentSeconds: { old: null, new: 2100 },
        },
      },
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T15:00:00.000Z',
        itemType: 'task',
        itemId: id,
        eventType: 'statusChanged',
        changes: { status: { old: 'started', new: 'done' } },
      },
    ]);
  });
});
