import { describe, expect, it } from 'vitest';

import { createTaskThroughApi } from '../_fixtures/task/task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('interrupt step API', () => {
  it('saves the step as Interrupted with its elapsed time, and records the status change', async () => {
    const { client, task } = await createTaskThroughApi(userId, 'Pack gym bag');
    const stepId = task.steps[0]?.id ?? '';

    const interrupted = await client
      .post('/rpc/tasks/interruptStep')
      .send({ json: { id: task.id, stepId, timeSpentSeconds: 180 } });
    const saved = await client.post('/rpc/tasks/get').send({ json: { id: task.id } });
    const log = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(interrupted.status).toBe(200);
    expect(saved.body.json).toMatchObject({
      status: task.status,
      steps: [{ status: 'interrupted', timeSpentSeconds: 180, estimateSeconds: 300 }],
    });
    expect(log.body.json).toContainEqual(
      expect.objectContaining({
        itemType: 'step',
        itemId: stepId,
        eventType: 'statusChanged',
        changes: expect.objectContaining({
          status: { old: 'ready', new: 'interrupted' },
          timeSpentSeconds: { old: null, new: 180 },
        }),
      })
    );
  });

  it('marks an interrupted step done with the total time it is sent', async () => {
    const { client, task } = await createTaskThroughApi(userId, 'Pack gym bag');
    const stepId = task.steps[0]?.id ?? '';
    await client
      .post('/rpc/tasks/interruptStep')
      .send({ json: { id: task.id, stepId, timeSpentSeconds: 180 } });

    const done = await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id: task.id, stepId, timeSpentSeconds: 240 } });

    expect(done.body.json).toMatchObject({
      status: 'done',
      steps: [{ status: 'done', timeSpentSeconds: 240 }],
    });
  });

  it('keeps an interrupted step at 1 min elapsed when its title and estimate change', async () => {
    const { client, task } = await createTaskThroughApi(userId, 'Counters');
    const stepId = task.steps[0]?.id ?? '';
    await client
      .post('/rpc/tasks/interruptStep')
      .send({ json: { id: task.id, stepId, timeSpentSeconds: 60 } });

    const updated = await client.post('/rpc/tasks/update').send({
      json: {
        id: task.id,
        title: 'Counters',
        steps: [{ id: stepId, title: 'Wipe counters', estimateSeconds: 30 }],
        due: null,
        repeat: null,
      },
    });
    const saved = await client.post('/rpc/tasks/get').send({ json: { id: task.id } });

    expect(updated.status).toBe(200);
    expect(saved.body.json.steps).toEqual([
      expect.objectContaining({
        title: 'Wipe counters',
        estimateSeconds: 30,
        status: 'interrupted',
        timeSpentSeconds: 60,
      }),
    ]);
  });

  it('refuses to interrupt a step of a Done task', async () => {
    const { client, task } = await createTaskThroughApi(userId, 'Pack gym bag');
    const stepId = task.steps[0]?.id ?? '';
    await client
      .post('/rpc/tasks/markStepDone')
      .send({ json: { id: task.id, stepId, timeSpentSeconds: 60 } });

    const interrupted = await client
      .post('/rpc/tasks/interruptStep')
      .send({ json: { id: task.id, stepId, timeSpentSeconds: 60 } });

    expect(interrupted.status).toBe(423);
  });

  it('refuses a step that does not belong to the task', async () => {
    const { client, task } = await createTaskThroughApi(userId, 'Pack gym bag');

    const interrupted = await client.post('/rpc/tasks/interruptStep').send({
      json: {
        id: task.id,
        stepId: '11111111-1111-4111-8111-111111111111',
        timeSpentSeconds: 60,
      },
    });

    expect(interrupted.status).toBe(404);
  });
});
