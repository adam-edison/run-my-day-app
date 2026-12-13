import { describe, expect, it } from 'vitest';

import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { openTaskApiWithClock } from '../_fixtures/task/task-api';

describe('undoing changes to a recurring task through the API', () => {
  it('brings back 3 times left when the completion of daily ending after 3 times is undone', async () => {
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
    clock.currentTime = new Date('2026-12-16T15:05:00.000Z');
    const completed = await client.post('/rpc/tasks/complete').send({ json: { id } });
    clock.currentTime = new Date('2026-12-16T15:06:00.000Z');

    const restored = await client.post('/rpc/tasks/restoreProgress').send({
      json: {
        id,
        status: 'ready',
        steps: [{ id: steps[0].id, status: 'ready', timeSpentSeconds: null }],
        due: { date: '2026-12-16', time: null },
        repeat: {
          type: 'dueDates',
          rule: { frequency: 'daily', interval: 1, skipWeekends: false },
          ends: { type: 'afterCount', count: 3 },
        },
      },
    });

    expect(completed.body.json.repeat.ends).toEqual({ type: 'afterCount', count: 2 });
    expect(restored.status).toBe(200);
    expect([restored.body.json.due, restored.body.json.repeat.ends]).toEqual([
      { date: '2026-12-16', time: null },
      { type: 'afterCount', count: 3 },
    ]);
  });

  it('keeps the earlier completion in the history and records the move back when a skip is undone', async () => {
    const clock = new ClockClientFake(new Date('2026-12-11T15:00:00.000Z'));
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
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Water plants' } });
    const { id, steps } = create.body.json;
    const weekly = {
      type: 'dueDates',
      rule: { frequency: 'weekly', interval: 1, days: ['friday'] },
      ends: { type: 'never' },
    };
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Water plants',
        steps: [{ id: steps[0].id, title: 'Water plants', estimateSeconds: 300 }],
        due: { date: '2026-12-11', time: null },
        repeat: weekly,
      },
    });
    clock.currentTime = new Date('2026-12-11T15:05:00.000Z');
    await client.post('/rpc/tasks/complete').send({ json: { id } });
    clock.currentTime = new Date('2026-12-12T15:00:00.000Z');
    await client.post('/rpc/tasks/skipOccurrence').send({ json: { id } });
    clock.currentTime = new Date('2026-12-12T15:01:00.000Z');

    const restored = await client.post('/rpc/tasks/restoreProgress').send({
      json: {
        id,
        status: 'ready',
        steps: [{ id: steps[0].id, status: 'ready', timeSpentSeconds: null }],
        due: { date: '2026-12-18', time: null },
        repeat: weekly,
      },
    });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });
    const times = list.body.json.map((event: { occurredAt: string }) => event.occurredAt);

    expect(restored.body.json.due).toEqual({ date: '2026-12-18', time: null });
    expect(times).toContain('2026-12-11T15:05:00.000Z');
    expect(list.body.json.at(-1)).toMatchObject({
      occurredAt: '2026-12-12T15:01:00.000Z',
      eventType: 'edited',
      changes: {
        due: {
          old: { date: '2026-12-25', time: null },
          new: { date: '2026-12-18', time: null },
        },
      },
    });
  });
});
