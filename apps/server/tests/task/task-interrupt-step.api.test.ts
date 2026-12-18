import { describe, expect, it } from 'vitest';

import { addRoutine } from '../_fixtures/routine/routine-api';
import { createTaskThroughApi } from '../_fixtures/task/task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('interrupt step API', () => {
  it('records an interrupted step and an incomplete run end', async () => {
    const { client, task } = await createTaskThroughApi(userId, 'Pack gym bag');
    const routineId = await addRoutine(client, 'Morning routine');
    const stepId = task.steps[0]?.id ?? '';

    const interrupted = await client.post('/rpc/tasks/interruptStep').send({
      json: {
        id: task.id,
        stepId,
        timeSpentSeconds: 180,
        routineId,
        runId: '7b0f5d36-3c1f-4a2e-9d8b-5f6e1c2a3b4d',
        routineName: 'Morning routine',
        completedSteps: 1,
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id: task.id } });
    const log = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(interrupted.status).toBe(200);
    expect(get.body.json.steps[0]).toMatchObject({
      status: 'interrupted',
      timeSpentSeconds: 180,
    });
    expect(log.body.json).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          itemType: 'step',
          itemId: stepId,
          eventType: 'statusChanged',
          changes: expect.objectContaining({
            status: { old: 'ready', new: 'interrupted' },
            timeSpentSeconds: { old: null, new: 180 },
          }),
        }),
        expect.objectContaining({
          itemType: 'step',
          itemId: stepId,
          eventType: 'run',
          changes: expect.objectContaining({ realSeconds: 180, outcome: 'interrupted' }),
        }),
        expect.objectContaining({
          itemType: 'routine',
          itemId: routineId,
          eventType: 'runEnded',
          changes: {
            runId: '7b0f5d36-3c1f-4a2e-9d8b-5f6e1c2a3b4d',
            routineName: 'Morning routine',
            outcome: 'incomplete',
            completedSteps: 1,
          },
        }),
      ])
    );
  });

  it('stops a paused run and records the interrupted step and incomplete run', async () => {
    const { client, task } = await createTaskThroughApi(userId, 'Pack gym bag');
    const routineId = await addRoutine(client, 'Morning routine');
    const stepId = task.steps[0]?.id ?? '';
    await client.post('/rpc/routines/pauseRun').send({ json: { id: routineId } });

    const interrupted = await client.post('/rpc/tasks/interruptStep').send({
      json: {
        id: task.id,
        stepId,
        timeSpentSeconds: 180,
        routineId,
        runId: '7b0f5d36-3c1f-4a2e-9d8b-5f6e1c2a3b4d',
        routineName: 'Morning routine',
        completedSteps: 0,
      },
    });
    const get = await client.post('/rpc/tasks/get').send({ json: { id: task.id } });
    const log = await client.post('/rpc/activityLog/list').send({ json: {} });

    expect(interrupted.status).toBe(200);
    expect(get.body.json.steps[0]).toMatchObject({
      status: 'interrupted',
      timeSpentSeconds: 180,
    });
    expect(log.body.json).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          itemType: 'step',
          itemId: stepId,
          eventType: 'statusChanged',
          changes: expect.objectContaining({
            status: { old: 'ready', new: 'interrupted' },
            timeSpentSeconds: { old: null, new: 180 },
          }),
        }),
        expect.objectContaining({
          itemType: 'routine',
          itemId: routineId,
          eventType: 'runPaused',
          changes: {},
        }),
        expect.objectContaining({
          itemType: 'step',
          itemId: stepId,
          eventType: 'run',
          changes: expect.objectContaining({ realSeconds: 180, outcome: 'interrupted' }),
        }),
        expect.objectContaining({
          itemType: 'routine',
          itemId: routineId,
          eventType: 'runEnded',
          changes: {
            runId: '7b0f5d36-3c1f-4a2e-9d8b-5f6e1c2a3b4d',
            routineName: 'Morning routine',
            outcome: 'incomplete',
            completedSteps: 0,
          },
        }),
      ])
    );
  });

  it('refuses when the task is not running', async () => {
    const { client, task } = await createTaskThroughApi(userId, 'Pack gym bag');
    const routineId = await addRoutine(client, 'Morning routine');
    const stepId = task.steps[0]?.id ?? '';
    await client.post('/rpc/tasks/markStepDone').send({
      json: { id: task.id, stepId, timeSpentSeconds: 60 },
    });

    const interrupted = await client.post('/rpc/tasks/interruptStep').send({
      json: {
        id: task.id,
        stepId,
        timeSpentSeconds: 60,
        routineId,
        runId: '7b0f5d36-3c1f-4a2e-9d8b-5f6e1c2a3b4d',
        routineName: 'Morning routine',
        completedSteps: 0,
      },
    });

    expect(interrupted.status).toBe(423);
  });

  it('refuses when the step does not belong to the task', async () => {
    const { client, task } = await createTaskThroughApi(userId, 'Pack gym bag');
    const routineId = await addRoutine(client, 'Morning routine');

    const interrupted = await client.post('/rpc/tasks/interruptStep').send({
      json: {
        id: task.id,
        stepId: '11111111-1111-4111-8111-111111111111',
        timeSpentSeconds: 60,
        routineId,
        runId: '7b0f5d36-3c1f-4a2e-9d8b-5f6e1c2a3b4d',
        routineName: 'Morning routine',
        completedSteps: 0,
      },
    });

    expect(interrupted.status).toBe(404);
  });

  it('returns remaining time on the next run after an interrupted step', async () => {
    const { client, task } = await createTaskThroughApi(userId, 'Pack gym bag');
    const routineId = await addRoutine(client, 'Morning routine');
    const stepId = task.steps[0]?.id ?? '';
    await client.post('/rpc/tasks/interruptStep').send({
      json: {
        id: task.id,
        stepId,
        timeSpentSeconds: 180,
        routineId,
        runId: '7b0f5d36-3c1f-4a2e-9d8b-5f6e1c2a3b4d',
        routineName: 'Morning routine',
        completedSteps: 0,
      },
    });

    const get = await client.post('/rpc/tasks/get').send({ json: { id: task.id } });

    expect(get.body.json.steps[0]).toMatchObject({
      status: 'interrupted',
      timeSpentSeconds: 180,
      estimateSeconds: 300,
    });
  });
});
