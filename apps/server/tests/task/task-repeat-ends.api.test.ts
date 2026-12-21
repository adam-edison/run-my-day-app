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
        groups: [],
        steps: [{ id: steps[0].id, title: 'Take antibiotics', estimateSeconds: 60, groupId: null }],
        due: { date: '2026-12-16', time: null, isOptional: false },
        repeat: {
          type: 'dueDates',
          ifMissed: 'oweAll',
          rule: { frequency: 'daily', interval: 1, skipWeekends: false },
          ends: { type: 'afterCount', count: 2, completedCount: 0 },
        },
      },
    });
    const first = await client.post('/rpc/tasks/complete').send({ json: { id } });
    const second = await client.post('/rpc/tasks/complete').send({ json: { id } });

    expect([update.status, first.status, second.status]).toEqual([200, 200, 200]);
    expect([first.body.json.status, first.body.json.due, first.body.json.repeat]).toEqual([
      'ready',
      { date: '2026-12-17', time: null, isOptional: false },
      {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'afterCount', count: 2, completedCount: 1 },
      },
    ]);
    expect([second.body.json.status, second.body.json.due, second.body.json.repeat]).toEqual([
      'done',
      { date: '2026-12-17', time: null, isOptional: false },
      null,
    ]);
  });

  it('keeps the repeat of a canceled task and records only the status change', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-12-16T16:00:00.000Z')
    ).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Water plants' } });
    const { id, steps } = create.body.json;
    const weekly = {
      type: 'dueDates',
      ifMissed: 'oweAll',
      rule: { frequency: 'weekly', interval: 1, days: ['friday'] },
      ends: { type: 'never' },
    };
    const saved = {
      id,
      title: 'Water plants',
      groups: [],
      steps: [{ id: steps[0].id, title: 'Water plants', estimateSeconds: 300, groupId: null }],
      due: { date: '2026-12-18', time: null, isOptional: false },
      repeat: weekly,
    };
    await client.post('/rpc/tasks/update').send({ json: saved });

    const canceled = await client
      .post('/rpc/tasks/update')
      .send({ json: { ...saved, status: 'canceled' } });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(canceled.status).toBe(200);
    expect([get.body.json.status, get.body.json.due, get.body.json.repeat]).toEqual([
      'canceled',
      { date: '2026-12-18', time: null, isOptional: false },
      weekly,
    ]);
    expect(list.body.json.slice(-2)).toMatchObject([
      { itemId: id, eventType: 'edited', changes: { repeat: { old: null, new: weekly } } },
      { itemId: id, eventType: 'statusChanged', changes: { status: { new: 'canceled' } } },
    ]);
  });

  it('moves a canceled weekly task set back to Ready to the next Friday when it is completed', async () => {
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
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Water plants' } });
    const { id, steps } = create.body.json;
    const weekly = {
      type: 'dueDates',
      ifMissed: 'oweAll',
      rule: { frequency: 'weekly', interval: 1, days: ['friday'] },
      ends: { type: 'never' },
    };
    const saved = {
      id,
      title: 'Water plants',
      groups: [],
      steps: [{ id: steps[0].id, title: 'Water plants', estimateSeconds: 300, groupId: null }],
      due: { date: '2026-12-18', time: null, isOptional: false },
      repeat: weekly,
    };
    await client.post('/rpc/tasks/update').send({ json: { ...saved, status: 'canceled' } });
    const ready = await client
      .post('/rpc/tasks/update')
      .send({ json: { ...saved, status: 'ready' } });
    const completed = await client.post('/rpc/tasks/complete').send({ json: { id } });

    expect([ready.status, completed.status]).toEqual([200, 200]);
    expect([ready.body.json.task.status, ready.body.json.task.repeat]).toEqual(['ready', weekly]);
    expect([
      completed.body.json.status,
      completed.body.json.due,
      completed.body.json.repeat,
    ]).toEqual(['ready', { date: '2026-12-25', time: null, isOptional: false }, weekly]);
  });
});
