import { describe, expect, it } from 'vitest';

import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { openTaskApiWithClock } from '../_fixtures/task/task-api';

describe('the completions of a repeat that ends after a number of times', () => {
  it('keeps the saved completions when an editor sends 0 done, and refuses a number not above them', async () => {
    const clock = new ClockClientFake(new Date('2026-12-16T15:00:00.000Z'));
    const client = openTaskApiWithClock('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', clock).set(
      'X-CSRF-Token',
      'orpc'
    );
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
    const rule = { frequency: 'daily', interval: 1, skipWeekends: false };
    const edit = {
      id,
      title: 'Take antibiotics',
      groups: [],
      steps: [{ id: steps[0].id, title: 'Take antibiotics', estimateSeconds: 60, groupId: null }],
      due: { date: '2026-12-16', time: null, isOptional: false },
    };
    await client.post('/rpc/tasks/update').send({
      json: {
        ...edit,
        repeat: {
          type: 'dueDates',
          ifMissed: 'oweAll',
          rule,
          ends: { type: 'afterCount', count: 3, completedCount: 0 },
        },
      },
    });
    await client.post('/rpc/tasks/complete').send({ json: { id } });

    const raised = await client.post('/rpc/tasks/update').send({
      json: {
        ...edit,
        due: { date: '2026-12-17', time: null, isOptional: false },
        repeat: {
          type: 'dueDates',
          ifMissed: 'oweAll',
          rule,
          ends: { type: 'afterCount', count: 10, completedCount: 0 },
        },
      },
    });
    const lowered = await client.post('/rpc/tasks/update').send({
      json: {
        ...edit,
        due: { date: '2026-12-17', time: null, isOptional: false },
        repeat: {
          type: 'dueDates',
          ifMissed: 'oweAll',
          rule,
          ends: { type: 'afterCount', count: 1, completedCount: 0 },
        },
      },
    });

    expect(raised.body.json.task.repeat.ends).toEqual({
      type: 'afterCount',
      count: 10,
      completedCount: 1,
    });
    expect(lowered.status).toBe(412);
  });
});
