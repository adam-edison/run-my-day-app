import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

describe('recurring task events in the activity log API', () => {
  it('lists the step done, Done, Ready, the step back at Ready, and the due date move', async () => {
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
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Water plants',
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
    const marked = await client.post('/rpc/tasks/markStepDone').send({
      json: { id, stepId: steps[0].id, timeSpentSeconds: 240 },
    });
    const list = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect([marked.status, list.status]).toEqual([200, 200]);
    expect(list.body.json.slice(2)).toEqual([
      {
        id: expect.any(String),
        occurredAt: '2026-06-04T16:00:00.000Z',
        itemType: 'step',
        itemId: steps[0].id,
        eventType: 'statusChanged',
        changes: {
          status: { old: 'ready', new: 'done' },
          timeSpentSeconds: { old: null, new: 240 },
        },
      },
      {
        id: expect.any(String),
        occurredAt: '2026-06-04T16:00:00.000Z',
        itemType: 'task',
        itemId: id,
        eventType: 'statusChanged',
        changes: { status: { old: 'ready', new: 'done' } },
      },
      {
        id: expect.any(String),
        occurredAt: '2026-06-04T16:00:00.000Z',
        itemType: 'step',
        itemId: steps[0].id,
        eventType: 'statusChanged',
        changes: {
          status: { old: 'done', new: 'ready' },
          timeSpentSeconds: { old: 240, new: null },
        },
      },
      {
        id: expect.any(String),
        occurredAt: '2026-06-04T16:00:00.000Z',
        itemType: 'task',
        itemId: id,
        eventType: 'statusChanged',
        changes: { status: { old: 'done', new: 'ready' } },
      },
      {
        id: expect.any(String),
        occurredAt: '2026-06-04T16:00:00.000Z',
        itemType: 'task',
        itemId: id,
        eventType: 'edited',
        changes: {
          due: {
            old: { date: '2026-06-01', time: null, isOptional: false },
            new: { date: '2026-06-08', time: null, isOptional: false },
          },
        },
      },
    ]);
  });
});
