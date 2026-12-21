import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('moving the due date of a recurring task through the API', () => {
  it('keeps "Take out recycling", weekly on Thursday, on Thursdays after its due date moves to Friday the 12th', async () => {
    const client = openTaskApi(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      new Date('2026-06-12T16:00:00.000Z')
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
      .send({ json: { title: 'Take out recycling' } });
    const { id, steps } = create.body.json;
    const weekly = {
      type: 'dueDates',
      ifMissed: 'oweAll',
      rule: { frequency: 'weekly', interval: 1, days: ['thursday'] },
      ends: { type: 'never' },
    };
    const stepRequests = [
      { id: steps[0].id, title: 'Take out recycling', estimateSeconds: 300, groupId: null },
    ];
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Take out recycling',
        steps: stepRequests,
        due: { date: '2026-06-11', time: null, isOptional: false },
        repeat: weekly,
      },
    });
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Take out recycling',
        steps: stepRequests,
        due: { date: '2026-06-12', time: null, isOptional: false },
        repeat: weekly,
      },
    });

    const completed = await client.post('/rpc/tasks/complete').send({ json: { id } });

    expect(completed.status).toBe(200);
    expect(completed.body.json).toMatchObject({
      status: 'ready',
      due: { date: '2026-06-18', time: null, isOptional: false },
      repeat: weekly,
    });
  });
});
