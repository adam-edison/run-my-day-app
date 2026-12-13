import { describe, expect, it } from 'vitest';

import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { openTaskApiWithClock } from '../_fixtures/task/task-api';

describe('skipping the occurrence of a recurring task through the API', () => {
  it('moves daily ending after 3 times from Dec 16 to Dec 17 with 2 times left, and records the due date and repeat change', async () => {
    const clock = new ClockClientFake(new Date('2026-12-13T15:00:00.000Z'));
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
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Take antibiotics',
        steps: [{ id: steps[0].id, title: 'Take antibiotics', estimateSeconds: 60 }],
        due: { date: '2026-12-16', time: null },
        repeat: {
          type: 'dueDates',
          rule: { frequency: 'daily', interval: 1, skipWeekends: false },
          ends: { type: 'afterCount', count: 3 },
        },
      },
    });
    clock.currentTime = new Date('2026-12-13T15:05:00.000Z');

    const skipped = await client.post('/rpc/tasks/skipOccurrence').send({ json: { id } });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(skipped.status).toBe(200);
    expect(skipped.body.json).toMatchObject({
      status: 'ready',
      due: { date: '2026-12-17', time: null },
      repeat: {
        type: 'dueDates',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'afterCount', count: 2 },
      },
      steps: [{ id: steps[0].id, status: 'ready', timeSpentSeconds: null }],
    });
    expect(list.body.json.at(-1)).toEqual({
      id: expect.any(String),
      occurredAt: '2026-12-13T15:05:00.000Z',
      itemType: 'task',
      itemId: id,
      eventType: 'edited',
      changes: {
        due: {
          old: { date: '2026-12-16', time: null },
          new: { date: '2026-12-17', time: null },
        },
        repeat: {
          old: {
            type: 'dueDates',
            rule: { frequency: 'daily', interval: 1, skipWeekends: false },
            ends: { type: 'afterCount', count: 3 },
          },
          new: {
            type: 'dueDates',
            rule: { frequency: 'daily', interval: 1, skipWeekends: false },
            ends: { type: 'afterCount', count: 2 },
          },
        },
      },
    });
  });

  it('refuses to skip at the last time left, and keeps the due date Dec 16', async () => {
    const clock = new ClockClientFake(new Date('2026-12-13T15:00:00.000Z'));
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
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Take antibiotics',
        steps: [{ id: steps[0].id, title: 'Take antibiotics', estimateSeconds: 60 }],
        due: { date: '2026-12-16', time: null },
        repeat: {
          type: 'dueDates',
          rule: { frequency: 'daily', interval: 1, skipWeekends: false },
          ends: { type: 'afterCount', count: 1 },
        },
      },
    });

    const skipped = await client.post('/rpc/tasks/skipOccurrence').send({ json: { id } });
    const task = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect(skipped.status).toBe(400);
    expect(task.body.json.due).toEqual({ date: '2026-12-16', time: null });
  });
});
