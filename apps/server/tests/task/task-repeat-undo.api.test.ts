import { describe, expect, it } from 'vitest';

import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { openTaskApiWithClock } from '../_fixtures/task/task-api';

describe('undoing changes to a recurring task through the API', () => {
  it('brings back 0 done when the completion of daily ending after 3 times is undone, and counts 1 done, dated at the second completion, after completing again', async () => {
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
        groups: [],
        steps: [{ id: steps[0].id, title: 'Take antibiotics', estimateSeconds: 60, groupId: null }],
        due: { date: '2026-12-16', time: null, isOptional: false },
        repeat: {
          type: 'dueDates',
          ifMissed: 'oweAll',
          rule: { frequency: 'daily', interval: 1, skipWeekends: false },
          ends: { type: 'afterCount', count: 3, completedCount: 0 },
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
        due: { date: '2026-12-16', time: null, isOptional: false },
        repeat: {
          type: 'dueDates',
          ifMissed: 'oweAll',
          rule: { frequency: 'daily', interval: 1, skipWeekends: false },
          ends: { type: 'afterCount', count: 3, completedCount: 0 },
        },
        lastCompletedAt: null,
        completionCount: 0,
      },
    });

    clock.currentTime = new Date('2026-12-16T15:07:00.000Z');
    const again = await client.post('/rpc/tasks/complete').send({ json: { id } });
    const history = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(completed.body.json.repeat.ends).toEqual({
      type: 'afterCount',
      count: 3,
      completedCount: 1,
    });
    expect(restored.status).toBe(200);
    expect([restored.body.json.due, restored.body.json.repeat.ends]).toEqual([
      { date: '2026-12-16', time: null, isOptional: false },
      { type: 'afterCount', count: 3, completedCount: 0 },
    ]);
    expect(again.body.json.repeat.ends).toEqual({
      type: 'afterCount',
      count: 3,
      completedCount: 1,
    });
    expect(
      history.body.json.filter(
        (event: { itemType: string; eventType: string; changes: { status?: { new: string } } }) =>
          event.itemType === 'task' &&
          event.eventType === 'statusChanged' &&
          event.changes.status?.new === 'done'
      )
    ).toMatchObject([{ itemId: id, occurredAt: '2026-12-16T15:07:00.000Z' }]);
  });
});
