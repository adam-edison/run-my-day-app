import { describe, expect, it } from 'vitest';

import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { openTaskApiWithClock } from '../_fixtures/task/task-api';

describe('optional due dates through the API', () => {
  it('moves a missed optional daily task to today once the day ends, and saves the move with the next edit', async () => {
    const clock = new ClockClientFake(new Date('2026-12-14T15:00:00.000Z'));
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
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Stretch' } });
    const { id, steps } = create.body.json;
    const edit = {
      id,
      title: 'Stretch',
      steps: [{ id: steps[0].id, title: 'Stretch', estimateSeconds: 300 }],
      due: { date: '2026-12-14', time: null, isOptional: true },
      repeat: {
        type: 'dueDates',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ifMissed: 'oweAll',
        ends: { type: 'never' },
      },
    };
    await client.post('/rpc/tasks/update').send({ json: edit });

    clock.currentTime = new Date('2026-12-15T08:59:00.000Z');
    const beforeDayEnd = await client.post('/rpc/tasks/get').send({ json: { id } });
    clock.currentTime = new Date('2026-12-15T09:01:00.000Z');
    const afterDayEnd = await client.post('/rpc/tasks/list').send({ json: {} });
    const renamed = await client
      .post('/rpc/tasks/update')
      .send({ json: { ...edit, title: 'Stretch well', due: afterDayEnd.body.json[0].due } });

    expect(beforeDayEnd.body.json.due).toEqual({
      date: '2026-12-14',
      time: null,
      isOptional: true,
    });
    expect(afterDayEnd.body.json[0].due).toEqual({
      date: '2026-12-15',
      time: null,
      isOptional: true,
    });
    expect(renamed.body.json.task.due).toEqual({
      date: '2026-12-15',
      time: null,
      isOptional: true,
    });
  });
});
