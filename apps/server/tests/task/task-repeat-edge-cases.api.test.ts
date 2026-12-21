import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('task repeat API edge cases', () => {
  it('refuses a repeat on a task without a due date and keeps the task one-time', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Water plants' } });
    const { id, steps } = create.body.json;
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Water plants',
        groups: [],
        steps: [{ id: steps[0].id, title: 'Water plants', estimateSeconds: 300, groupId: null }],
        due: null,
        repeat: {
          type: 'dueDates',
          ifMissed: 'oweAll',
          rule: { frequency: 'weekly', interval: 1, days: ['friday'] },
          ends: { type: 'never' },
        },
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([update.status, get.status]).toEqual([400, 200]);
    expect(get.body.json.repeat).toBeNull();
  });

  it('refuses every 12 months on the 31st from April 30 and keeps the task one-time', async () => {
    const client = openTaskApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11').set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    const { id, steps } = create.body.json;
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Pay rent',
        groups: [],
        steps: [{ id: steps[0].id, title: 'Pay rent', estimateSeconds: 300, groupId: null }],
        due: { date: '2027-04-30', time: null, isOptional: false },
        repeat: {
          type: 'dueDates',
          ifMissed: 'oweAll',
          rule: { frequency: 'monthly', interval: 12, on: { type: 'day', day: 31 } },
          ends: { type: 'never' },
        },
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([update.status, get.status]).toEqual([400, 200]);
    expect(JSON.stringify(update.body)).toContain('This task would never come due again.');
    expect(get.body.json.repeat).toBeNull();
  });

  it('refuses adding a due date and a repeat to a Done task, and keeps it Done without them', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-06-04T16:00:00.000Z')
    ).set('X-CSRF-Token', 'orpc');
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Buy stamps' } });
    const { id, steps } = create.body.json;
    await client.post('/rpc/tasks/markStepDone').send({
      json: { id, stepId: steps[0].id, timeSpentSeconds: 600 },
    });
    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Buy stamps',
        groups: [],
        steps: [{ id: steps[0].id, title: 'Buy stamps', estimateSeconds: 300, groupId: null }],
        due: { date: '2026-06-20', time: null, isOptional: false },
        repeat: {
          type: 'dueDates',
          ifMissed: 'oweAll',
          rule: { frequency: 'weekly', interval: 1, days: ['saturday'] },
          ends: { type: 'never' },
        },
      },
    });

    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect(update.status).toBe(423);
    expect(get.body.json).toMatchObject({
      status: 'done',
      due: null,
      repeat: null,
      steps: [{ status: 'done', timeSpentSeconds: 600 }],
    });
  });

  it('keeps a canceled recurring task Canceled on its due date, with its repeat', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-06-04T16:00:00.000Z')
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

    const update = await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Water plants',
        status: 'canceled',
        groups: [],
        steps: [{ id: steps[0].id, title: 'Water plants', estimateSeconds: 300, groupId: null }],
        due: { date: '2026-06-01', time: null, isOptional: false },
        repeat: {
          type: 'dueDates',
          ifMissed: 'oweAll',
          rule: { frequency: 'weekly', interval: 1, days: ['monday'] },
          ends: { type: 'never' },
        },
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect(update.status).toBe(200);
    expect(get.body.json).toMatchObject({
      status: 'canceled',
      due: { date: '2026-06-01', time: null, isOptional: false },
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'weekly', interval: 1, days: ['monday'] },
        ends: { type: 'never' },
      },
    });
  });
});
