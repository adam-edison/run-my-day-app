import { describe, expect, it } from 'vitest';

import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { openTaskApiWithClock } from '../_fixtures/task/task-api';

describe('restoring task progress through the API', () => {
  it('restores a step marked done, and its task, to the progress they had before', async () => {
    const clock = new ClockClientFake(new Date('2026-12-12T15:00:00.000Z'));
    const client = openTaskApiWithClock('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', clock).set(
      'X-CSRF-Token',
      'orpc'
    );
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Buy stamps' } });
    const { id } = create.body.json;
    const stepId = create.body.json.steps[0].id;
    await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId, timeSpentSeconds: 2100 } });

    const restored = await client.post('/rpc/tasks/restoreProgress').send({
      json: {
        id,
        status: 'ready',
        steps: [{ id: stepId, status: 'ready', timeSpentSeconds: null }],
      },
    });

    expect(restored.status).toBe(200);
    expect(restored.body.json).toMatchObject({
      status: 'ready',
      steps: [{ id: stepId, status: 'ready', timeSpentSeconds: null }],
    });
  });

  it('removes the done event when the restore undoes it, and records it again on a redo', async () => {
    const clock = new ClockClientFake(new Date('2026-12-12T15:00:00.000Z'));
    const client = openTaskApiWithClock('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', clock).set(
      'X-CSRF-Token',
      'orpc'
    );
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Floor' } });
    const { id } = create.body.json;
    const stepId = create.body.json.steps[0].id;
    const before = {
      id,
      status: 'ready',
      steps: [{ id: stepId, status: 'ready', timeSpentSeconds: null }],
    };
    const after = {
      id,
      status: 'done',
      steps: [{ id: stepId, status: 'done', timeSpentSeconds: 300 }],
    };
    await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId, timeSpentSeconds: 300 } });
    clock.currentTime = new Date('2026-12-12T15:01:00.000Z');

    await client.post('/rpc/tasks/restoreProgress').send({ json: before });
    const afterUndo = await client.post('/rpc/activityLog/list').send({ json: {} });
    clock.currentTime = new Date('2026-12-12T15:02:00.000Z');
    await client.post('/rpc/tasks/restoreProgress').send({ json: after });
    const afterRedo = await client.post('/rpc/activityLog/list').send({ json: {} });
    expect(
      afterUndo.body.json.filter(
        (event: { eventType: string }) => event.eventType === 'statusChanged'
      )
    ).toEqual([]);
    expect(
      afterRedo.body.json.filter(
        (event: { eventType: string }) => event.eventType === 'statusChanged'
      )
    ).toMatchObject([
      { itemType: 'step', itemId: stepId, occurredAt: '2026-12-12T15:02:00.000Z' },
      { itemType: 'task', itemId: id, occurredAt: '2026-12-12T15:02:00.000Z' },
    ]);
  });
});
