import { describe, expect, it } from 'vitest';

import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { openTaskApiWithClock } from '../_fixtures/task/task-api';

const weeklyOnWednesday = {
  type: 'dueDates',
  ifMissed: 'oweAll',
  rule: { frequency: 'weekly', interval: 1, days: ['wednesday'] },
  ends: { type: 'never' },
};

describe('the last completed time of a task through the API', () => {
  it('stores the time of each completion of "Water the plants", weekly on Wednesday, and reads back the latest one', async () => {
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
      .send({ json: { title: 'Water the plants' } });
    const { id, steps } = create.body.json;
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Water the plants',
        groups: [],
        steps: [
          { id: steps[0].id, title: 'Water the plants', estimateSeconds: 300, groupId: null },
        ],
        due: { date: '2026-12-16', time: null, isOptional: false },
        repeat: weeklyOnWednesday,
      },
    });
    clock.currentTime = new Date('2026-12-16T15:05:00.000Z');
    const first = await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId: steps[0].id, timeSpentSeconds: 300 } });
    clock.currentTime = new Date('2026-12-23T09:30:00.000Z');
    const second = await client.post('/rpc/tasks/complete').send({ json: { id } });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([create.body.json.lastCompletedAt, first.body.json.lastCompletedAt]).toEqual([
      null,
      '2026-12-16T15:05:00.000Z',
    ]);
    expect(second.body.json.lastCompletedAt).toBe('2026-12-23T09:30:00.000Z');
    expect(get.body.json).toMatchObject({
      status: 'ready',
      due: { date: '2026-12-30', time: null, isOptional: false },
      lastCompletedAt: '2026-12-23T09:30:00.000Z',
      completionCount: 2,
    });
  });

  it('brings back the earlier completion time when the latest completion is undone', async () => {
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
      .send({ json: { title: 'Water the plants' } });
    const { id, steps } = create.body.json;
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Water the plants',
        groups: [],
        steps: [
          { id: steps[0].id, title: 'Water the plants', estimateSeconds: 300, groupId: null },
        ],
        due: { date: '2026-12-16', time: null, isOptional: false },
        repeat: weeklyOnWednesday,
      },
    });
    const first = await client.post('/rpc/tasks/complete').send({ json: { id } });
    clock.currentTime = new Date('2026-12-23T09:30:00.000Z');
    const second = await client.post('/rpc/tasks/complete').send({ json: { id } });

    const restored = await client.post('/rpc/tasks/restoreProgress').send({
      json: {
        id,
        status: 'ready',
        steps: [{ id: steps[0].id, status: 'ready', timeSpentSeconds: null }],
        due: { date: '2026-12-23', time: null, isOptional: false },
        repeat: weeklyOnWednesday,
        lastCompletedAt: '2026-12-16T15:00:00.000Z',
        completionCount: 0,
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect([first.body.json.lastCompletedAt, second.body.json.lastCompletedAt]).toEqual([
      '2026-12-16T15:00:00.000Z',
      '2026-12-23T09:30:00.000Z',
    ]);
    expect(restored.status).toBe(200);
    expect(get.body.json).toMatchObject({
      due: { date: '2026-12-23', time: null, isOptional: false },
      lastCompletedAt: '2026-12-16T15:00:00.000Z',
      completionCount: 0,
    });
  });

  it('stores the completion time of "Buy stamps", without a repeat, and keeps it after the task moves back to Ready', async () => {
    const clock = new ClockClientFake(new Date('2026-12-16T15:00:00.000Z'));
    const client = openTaskApiWithClock('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', clock).set(
      'X-CSRF-Token',
      'orpc'
    );
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Buy stamps' } });
    const { id } = create.body.json;
    const completed = await client.post('/rpc/tasks/complete').send({ json: { id } });
    clock.currentTime = new Date('2026-12-16T15:10:00.000Z');

    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Buy stamps',
        groups: [],
        steps: [
          {
            id: create.body.json.steps[0].id,
            title: 'Buy stamps',
            estimateSeconds: 300,
            groupId: null,
          },
        ],
        due: null,
        repeat: null,
        status: 'ready',
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id } });

    expect(completed.body.json.lastCompletedAt).toBe('2026-12-16T15:00:00.000Z');
    expect(get.body.json).toMatchObject({
      status: 'ready',
      lastCompletedAt: '2026-12-16T15:00:00.000Z',
      completionCount: 1,
    });
  });
});
