import { describe, expect, it } from 'vitest';

import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { openTaskApiWithClock } from '../_fixtures/task/task-api';

describe('undoing a completion through the API', () => {
  it('reopens the only step of a Done task, clears its time, and gives the task back Ready', async () => {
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
    clock.currentTime = new Date('2026-12-12T15:05:00.000Z');

    const reopened = await client.post('/rpc/tasks/reopenStep').send({ json: { id, stepId } });

    expect(reopened.status).toBe(200);
    expect(reopened.body.json).toMatchObject({
      status: 'ready',
      steps: [{ id: stepId, status: 'ready', timeSpentSeconds: null }],
    });
  });

  it('moves a Done task to Started and reopens only the steps its completion closed', async () => {
    const clock = new ClockClientFake(new Date('2026-12-12T09:00:00.000Z'));
    const client = openTaskApiWithClock('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', clock).set(
      'X-CSRF-Token',
      'orpc'
    );
    const create = await client
      .post('/rpc/tasks/create')
      .send({ json: { title: 'Clean kitchen' } });
    const { id } = create.body.json;
    const dishesId = create.body.json.steps[0].id;
    const floorId = '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7';
    const steps = [
      { id: dishesId, title: 'Dishes', estimateSeconds: 600 },
      { id: floorId, title: 'Floor', estimateSeconds: 600 },
    ];
    await client.post('/rpc/tasks/update').send({
      json: { id, title: 'Clean kitchen', status: 'started', steps, due: null, editEventId: null },
    });
    await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id, stepId: dishesId, timeSpentSeconds: 720 } });
    clock.currentTime = new Date('2026-12-12T18:00:00.000Z');
    await client.post('/rpc/tasks/complete').send({ json: { id } });
    clock.currentTime = new Date('2026-12-12T18:05:00.000Z');

    const moved = await client.post('/rpc/tasks/reopen').send({ json: { id, status: 'started' } });

    expect(moved.status).toBe(200);
    expect(moved.body.json).toMatchObject({
      status: 'started',
      steps: [
        { id: dishesId, status: 'done', timeSpentSeconds: 720 },
        { id: floorId, status: 'ready', timeSpentSeconds: null },
      ],
    });
  });

  it('restores a step and the task to the progress they had before', async () => {
    const clock = new ClockClientFake(new Date('2026-12-12T15:00:00.000Z'));
    const client = openTaskApiWithClock('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', clock).set(
      'X-CSRF-Token',
      'orpc'
    );
    const create = await client.post('/rpc/tasks/create').send({ json: { title: 'Buy stamps' } });
    const { id } = create.body.json;
    const stepId = create.body.json.steps[0].id;
    await client.post('/rpc/tasks/reopenStep').send({ json: { id, stepId } });

    const restored = await client.post('/rpc/tasks/restoreProgress').send({
      json: {
        id,
        status: 'done',
        steps: [{ id: stepId, status: 'done', timeSpentSeconds: 2100 }],
      },
    });

    expect(restored.status).toBe(200);
    expect(restored.body.json).toMatchObject({
      status: 'done',
      steps: [{ id: stepId, status: 'done', timeSpentSeconds: 2100 }],
    });
  });
});
