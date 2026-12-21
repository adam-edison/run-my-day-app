import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('task repeat last time API', () => {
  it('saves a daily task ending on Dec 17 moved to Dec 17, then completes it for good', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-12-15T16:00:00.000Z')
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
    const daily = {
      type: 'dueDates',
      ifMissed: 'oweAll',
      rule: { frequency: 'daily', interval: 1, skipWeekends: false },
      ends: { type: 'onDate', date: '2026-12-17' },
    };
    const saved = {
      id,
      title: 'Take antibiotics',
      groups: [],
      steps: [{ id: steps[0].id, title: 'Take antibiotics', estimateSeconds: 60, groupId: null }],
      due: { date: '2026-12-16', time: null, isOptional: false },
      repeat: daily,
    };
    await client.post('/rpc/tasks/update').send({ json: saved });

    const moved = await client
      .post('/rpc/tasks/update')
      .send({ json: { ...saved, due: { date: '2026-12-17', time: null, isOptional: false } } });
    const completed = await client.post('/rpc/tasks/complete').send({ json: { id } });

    expect([moved.status, completed.status]).toEqual([200, 200]);
    expect([moved.body.json.task.due, moved.body.json.task.repeat]).toEqual([
      { date: '2026-12-17', time: null, isOptional: false },
      daily,
    ]);
    expect([
      completed.body.json.status,
      completed.body.json.due,
      completed.body.json.repeat,
    ]).toEqual(['done', { date: '2026-12-17', time: null, isOptional: false }, null]);
  });

  it('saves a daily task on its last time moved from Dec 17 to Dec 18', async () => {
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
    const saved = {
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
    };
    await client.post('/rpc/tasks/update').send({ json: saved });
    await client.post('/rpc/tasks/complete').send({ json: { id } });
    const lastTime = {
      ...saved,
      due: { date: '2026-12-18', time: null, isOptional: false },
      repeat: saved.repeat,
    };

    const moved = await client.post('/rpc/tasks/update').send({ json: lastTime });

    expect(moved.status).toBe(200);
    expect([moved.body.json.task.due, moved.body.json.task.repeat]).toEqual([
      { date: '2026-12-18', time: null, isOptional: false },
      { ...saved.repeat, ends: { type: 'afterCount', count: 2, completedCount: 1 } },
    ]);
  });
});
