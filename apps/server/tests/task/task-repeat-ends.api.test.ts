import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('task repeat ends API', () => {
  it('moves a daily task ending after 2 times to Dec 17 at the first completion, and keeps it Done without a repeat at the second', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-12-16T16:00:00.000Z')
    ).set('X-CSRF-Token', 'orpc');
    await client.post('/rpc/dayAndTime/save').send({
      json: {
        dayStartsAt: '04:00',
        timeZoneMode: 'fixed',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    });
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Take antibiotics' } });
    const { id, steps } = create.body.json;
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Take antibiotics',
        steps: [{ id: steps[0].id, title: 'Take antibiotics', estimateSeconds: 60 }],
        due: { date: '2026-12-16', time: null },
        repeat: {
          type: 'dueDates',
          rule: { frequency: 'daily', interval: 1, skipWeekends: false },
          ends: { type: 'afterCount', count: 2 },
        },
      },
    });
    const first = await client.post('/rpc/tasks/complete').send({ json: { id } });
    const second = await client.post('/rpc/tasks/complete').send({ json: { id } });

    expect([update.status, first.status, second.status]).toEqual([200, 200, 200]);
    expect([first.body.json.status, first.body.json.due, first.body.json.repeat]).toEqual([
      'ready',
      { date: '2026-12-17', time: null },
      {
        type: 'dueDates',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'afterCount', count: 1 },
      },
    ]);
    expect([second.body.json.status, second.body.json.due, second.body.json.repeat]).toEqual([
      'done',
      { date: '2026-12-17', time: null },
      null,
    ]);
  });

  it('removes the repeat of a canceled task and records the repeat removal', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-12-16T16:00:00.000Z')
    ).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Water plants' } });
    const { id, steps } = create.body.json;
    const weekly = {
      type: 'dueDates',
      rule: { frequency: 'weekly', interval: 1, days: ['friday'] },
      ends: { type: 'never' },
    };
    const saved = {
      id,
      title: 'Water plants',
      steps: [{ id: steps[0].id, title: 'Water plants', estimateSeconds: 300 }],
      due: { date: '2026-12-18', time: null },
      repeat: weekly,
    };
    await client.post('/rpc/tasks/update').send({ json: saved });

    const canceled = await client
      .post('/rpc/tasks/update')
      .send({ json: { ...saved, status: 'canceled' } });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(canceled.status).toBe(200);
    expect([canceled.body.json.task.status, canceled.body.json.task.repeat]).toEqual([
      'canceled',
      null,
    ]);
    expect(list.body.json.slice(-2)).toMatchObject([
      { itemId: id, eventType: 'edited', changes: { repeat: { old: weekly, new: null } } },
      { itemId: id, eventType: 'statusChanged', changes: { status: { new: 'canceled' } } },
    ]);
  });
});
