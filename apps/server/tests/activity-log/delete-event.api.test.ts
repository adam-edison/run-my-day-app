import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';
import { toStepRequests } from '../_fixtures/task/step-requests';

describe('task delete event API', () => {
  it('records the status, priority, due date, and repeat of a deleted task', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-12-10T10:00:00.000Z')
    ).set('X-CSRF-Token', 'orpc');
    const repeat = {
      type: 'dueDates',
      rule: { frequency: 'weekly', interval: 1, days: ['friday'] },
      ends: { type: 'never' },
    };
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Renew passport' } });
    const { id } = create.body.json;
    const steps = toStepRequests(create.body.json.steps);
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Renew passport',
        status: 'backlog',
        priority: 'high',
        steps,
        due: { date: '2026-12-18', time: '17:00' },
        repeat,
        editEventId: null,
      },
    });
    const deleted = await client.post('/rpc/tasks/delete').send({ json: { id } });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect([update.status, deleted.status, list.status]).toEqual([200, 200, 200]);
    expect(list.body.json.at(-1)).toEqual({
      id: expect.any(String),
      occurredAt: '2026-12-10T10:00:00.000Z',
      itemType: 'task',
      itemId: id,
      eventType: 'deleted',
      changes: {
        title: { old: 'Renew passport', new: null },
        steps: {
          old: [
            {
              id: create.body.json.steps[0].id,
              title: 'Renew passport',
              estimateSeconds: 300,
              loopCount: 1,
              waitForDone: false,
            },
          ],
          new: null,
        },
        status: { old: 'backlog', new: null },
        priority: { old: 'high', new: null },
        notes: { old: '', new: null },
        due: { old: { date: '2026-12-18', time: '17:00' }, new: null },
        repeat: {
          old: {
            type: 'dueDates',
            rule: { frequency: 'weekly', interval: 1, days: ['friday'] },
            ends: { type: 'never' },
          },
          new: null,
        },
      },
    });
  });
});
