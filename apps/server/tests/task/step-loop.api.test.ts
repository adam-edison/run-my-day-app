import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('step loop API', () => {
  it('keeps the saved loop count when a save leaves out the loop count', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Workout' } });
    const { id, steps } = create.body.json;
    const looped = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Workout',
        steps: [{ id: steps[0].id, title: 'Push-ups', estimateSeconds: 120, loopCount: 3 }],
      },
    });
    const renamed = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Workout',
        steps: [{ id: steps[0].id, title: '10 push-ups', estimateSeconds: 120 }],
      },
    });

    expect([looped.status, renamed.status]).toEqual([200, 200]);
    expect(renamed.body.json.steps[0]).toEqual({
      id: steps[0].id,
      title: '10 push-ups',
      estimateSeconds: 120,
      loopCount: 3,
      status: 'ready',
      timeSpentSeconds: null,
      groupId: null,
    });
  });

  it('lists a loop count change as an edit of the steps with the old and new loop count', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-12-10T16:00:00.000Z')
    ).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Workout' } });
    const { id, steps } = create.body.json;
    const stepRequests = [
      { id: steps[0].id, title: 'Workout', estimateSeconds: 300, loopCount: 3 },
    ];
    const update = await client
      .post('/rpc/tasks/update')
      .send({ json: { id, title: 'Workout', steps: stepRequests } });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect([create.status, update.status, list.status]).toEqual([200, 200, 200]);
    expect(list.body.json.slice(1)).toEqual([
      {
        id: expect.any(String),
        occurredAt: '2026-12-10T16:00:00.000Z',
        itemType: 'task',
        itemId: id,
        eventType: 'edited',
        changes: {
          steps: {
            old: [
              {
                id: steps[0].id,
                title: 'Workout',
                estimateSeconds: 300,
                loopCount: 1,
                groupId: null,
              },
            ],
            new: [
              {
                id: steps[0].id,
                title: 'Workout',
                estimateSeconds: 300,
                loopCount: 3,
                groupId: null,
              },
            ],
          },
        },
      },
    ]);
  });
});
