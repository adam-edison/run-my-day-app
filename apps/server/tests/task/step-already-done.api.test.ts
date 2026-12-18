import { describe, expect, it } from 'vitest';

import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { openTaskApiWithClock } from '../_fixtures/task/task-api';

describe('marking a step that is already done through the API', () => {
  it('refuses the second mark, and keeps the first time spent and its single done event', async () => {
    const clock = new ClockClientFake(new Date('2026-12-16T15:00:00.000Z'));
    const client = openTaskApiWithClock('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', clock).set(
      'X-CSRF-Token',
      'orpc'
    );
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Clean kitchen' } });
    const { id } = create.body.json;
    const dishesId = create.body.json.steps[0].id;
    await client.post('/rpc/tasks/update').send({
      json: {
        id,
        title: 'Clean kitchen',
        groups: [],
        steps: [
          { id: dishesId, title: 'Dishes', estimateSeconds: 600, groupId: null },
          { title: 'Counters', estimateSeconds: 300, groupId: null },
        ],
        due: null,
        repeat: null,
        editEventId: null,
      },
    });
    await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId: dishesId, timeSpentSeconds: 1200 } });
    clock.currentTime = new Date('2026-12-16T15:05:00.000Z');

    const again = await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId: dishesId, timeSpentSeconds: 720 } });
    const task = await client.post('/rpc/tasks/get').send({ json: { id } });
    const events = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(again.status).toBe(409);
    expect(again.body.json).toMatchObject({
      code: 'CONFLICT',
      message: 'This step is already done.',
    });
    expect(task.body.json.steps[0]).toMatchObject({
      id: dishesId,
      status: 'done',
      timeSpentSeconds: 1200,
    });
    expect(
      events.body.json
        .filter((event: { eventType: string }) => event.eventType === 'statusChanged')
        .map((event: { itemId: string; occurredAt: string }) => [event.itemId, event.occurredAt])
    ).toEqual([[dishesId, '2026-12-16T15:00:00.000Z']]);
  });
});
