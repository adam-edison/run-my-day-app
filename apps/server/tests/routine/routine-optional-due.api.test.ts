import { describe, expect, it } from 'vitest';

import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { addRoutine, addTaskWithEstimate, saveRoutine } from '../_fixtures/routine/routine-api';
import { openTaskApiWithClock } from '../_fixtures/task/task-api';

const userId = '7a1c5e3d-2b4f-4d6a-9c8e-0f1a2b3c4d5e';

describe('optional tasks inside routines through the API', () => {
  it('returns the same new date as the task list once the day ends, in the routine of the task, in the routine that includes it, and in the answer to a rename', async () => {
    const clock = new ClockClientFake(new Date('2026-12-14T15:00:00.000Z'));
    const client = openTaskApiWithClock(userId, clock).set('X-CSRF-Token', 'orpc');
    await client.post('/rpc/dayAndTime/save').send({
      json: {
        dayStartsAt: '04:00',
        timeZoneMode: 'fixed',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    });
    const stretch = await addTaskWithEstimate(client, 'Stretch', 300);
    await client.post('/rpc/tasks/update').send({
      json: {
        id: stretch,
        due: { date: '2026-12-14', time: null, isOptional: true },
        repeat: {
          type: 'dueDates',
          rule: { frequency: 'weekly', interval: 1, days: ['monday', 'wednesday', 'friday'] },
          ifMissed: 'oweAll',
          ends: { type: 'never' },
        },
        editEventId: null,
      },
    });
    const morning = await addRoutine(client, 'Morning routine');
    const day = await addRoutine(client, 'Day routine');
    const morningEntries = [{ taskId: stretch }];
    await saveRoutine(client, { id: morning, name: 'Morning routine', entries: morningEntries });
    await saveRoutine(client, {
      id: day,
      name: 'Day routine',
      entries: [{ routineId: morning }],
    });

    clock.currentTime = new Date('2026-12-15T08:59:00.000Z');
    const beforeDayEnd = await client.post('/rpc/routines/get').send({ json: { id: morning } });
    clock.currentTime = new Date('2026-12-15T09:01:00.000Z');
    const tasks = await client.post('/rpc/tasks/list').send({ json: {} });
    const get = await client.post('/rpc/routines/get').send({ json: { id: morning } });
    const list = await client.post('/rpc/routines/list').send({ json: {} });
    const renamed = await saveRoutine(client, {
      id: morning,
      name: 'Weekday routine',
      entries: morningEntries,
    });

    const [task] = tasks.body.json;
    expect(beforeDayEnd.body.json.entries[0].task.due.date).toBe('2026-12-14');
    expect(task.due).toEqual({ date: '2026-12-16', time: null, isOptional: true });
    expect(get.body.json.entries).toEqual([{ id: expect.any(String), task }]);
    expect(list.body.json).toMatchObject([
      { name: 'Morning routine', entries: [{ task }] },
      { name: 'Day routine', entries: [{ routine: { entries: [{ task }] } }] },
    ]);
    expect(renamed.body.json).toMatchObject({ name: 'Weekday routine', entries: [{ task }] });
  });
});
