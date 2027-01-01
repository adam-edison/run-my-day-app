import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { toSkips, toStepRun } from '../_fixtures/device-sync/last-task-runs';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('the last run of each task in the copy for a device, with PostgreSQL', () => {
  it('holds the reason and the moment of a skip and of a stop, and no reason after a newer run', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.231');
    const plants = await client.post('/api/tasks').send({ title: 'Water plants' });
    const machine = await client.post('/api/tasks').send({ title: 'Clean the coffee machine' });
    const dishes = await client.post('/api/tasks').send({ title: 'Dishes' });
    const plantsRun = toStepRun(plants.body, '2026-12-28T07:00:00.000Z');
    const machineRun = toStepRun(machine.body, '2026-12-28T07:00:10.000Z');
    const dishesRun = toStepRun(dishes.body, '2026-12-28T06:59:00.000Z');
    const morning = {
      runId: '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d31',
      routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c31',
      routineName: 'Morning routine',
      endedAt: '2026-12-28T07:10:00.000Z',
      outcome: 'complete',
      stepRuns: [
        { ...dishesRun, outcome: 'skipped' },
        { ...plantsRun, outcome: 'skipped', skippedAfterMilliseconds: 10_500 },
        { ...machineRun, outcome: 'interrupted', realSeconds: 590, stopReason: 'viewTimeUp' },
      ],
    };
    const evening = {
      runId: '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d32',
      taskId: dishes.body.id,
      endedAt: '2026-12-28T19:05:00.000Z',
      outcome: 'complete',
      stepRuns: [
        {
          ...dishesRun,
          startedAt: '2026-12-28T19:00:00.000Z',
          realSeconds: 300,
          outcome: 'done',
        },
      ],
    };

    const ended = await client
      .post('/rpc/activityLog/recordRunEnd')
      .set('X-CSRF-Token', 'orpc')
      .send({ json: morning });
    const before = await client.get('/api/device-sync/copy');
    await client
      .post('/rpc/activityLog/recordRunEnd')
      .set('X-CSRF-Token', 'orpc')
      .send({ json: evening });
    const after = await client.get('/api/device-sync/copy');

    const plantsSkip = { reason: 'skipped', skippedAt: '2026-12-28T07:00:10.500Z' };
    const machineStop = { reason: 'viewTimeUp', skippedAt: '2026-12-28T07:10:00.000Z' };
    const oldSkip = { reason: 'skipped', skippedAt: '2026-12-28T06:59:00.000Z' };
    expect(ended.status).toBe(200);
    expect(toSkips(before.body.lastTaskRuns)).toEqual({
      [plants.body.id]: plantsSkip,
      [machine.body.id]: machineStop,
      [dishes.body.id]: oldSkip,
    });
    expect(toSkips(after.body.lastTaskRuns)).toEqual({
      [plants.body.id]: plantsSkip,
      [machine.body.id]: machineStop,
      [dishes.body.id]: null,
    });
  });

  it('holds the skip of a background step that began before a newer run, and ended after it', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.234');
    const laundry = await client.post('/api/tasks').send({ title: 'Laundry' });
    const wash = toStepRun(laundry.body, '2026-12-28T09:05:00.000Z');
    const loadDryer = toStepRun(laundry.body, '2026-12-28T09:20:00.000Z');
    const byHand = {
      runId: '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d35',
      taskId: laundry.body.id,
      endedAt: '2026-12-28T09:25:00.000Z',
      outcome: 'complete',
      stepRuns: [{ ...loadDryer, realSeconds: 300, outcome: 'done' }],
    };
    const housework = {
      runId: '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d34',
      routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c34',
      routineName: 'Housework',
      endedAt: '2026-12-28T09:30:00.000Z',
      outcome: 'complete',
      stepRuns: [{ ...wash, outcome: 'skipped', skippedAfterMilliseconds: 1_500_000 }],
    };

    for (const json of [byHand, housework]) {
      await client.post('/rpc/activityLog/recordRunEnd').set('X-CSRF-Token', 'orpc').send({ json });
    }

    const copy = await client.get('/api/device-sync/copy');
    const skip = { reason: 'skipped', skippedAt: '2026-12-28T09:30:00.000Z' };
    expect(toSkips(copy.body.lastTaskRuns)).toEqual({ [laundry.body.id]: skip });
  });

  it('holds nothing for another user', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.232');
    const other = await signUpAgent(app, '203.0.113.233');
    const plants = await client.post('/api/tasks').send({ title: 'Water plants' });
    const startedAt = '2026-12-28T07:00:00.000Z';
    const runEnd = {
      runId: '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d33',
      routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c33',
      routineName: 'Morning routine',
      endedAt: '2026-12-28T07:10:00.000Z',
      outcome: 'complete',
      stepRuns: [{ ...toStepRun(plants.body, startedAt), outcome: 'skipped' }],
    };
    await client
      .post('/rpc/activityLog/recordRunEnd')
      .set('X-CSRF-Token', 'orpc')
      .send({ json: runEnd });

    const copy = await client.get('/api/device-sync/copy');
    const otherCopy = await other.get('/api/device-sync/copy');

    expect(Object.keys(toSkips(copy.body.lastTaskRuns))).toEqual([plants.body.id]);
    expect(otherCopy.body.lastTaskRuns).toEqual([]);
  });
});
