import { describe, expect, it } from 'vitest';

import { RunningDeviceRepository } from '../../src/running-device/running-device.repository';
import { runningDevice } from '../../src/running-device/running-device.schema';
import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { toSavedRun } from '../_fixtures/running-device/saved-run';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

const phoneId = 'd1b2c3d4-0000-4000-8000-000000000001';
const laptopId = 'd1b2c3d4-0000-4000-8000-000000000002';
const morningRunId = '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a';
const errandsRunId = '1d2e3f4a-5b6c-4d7e-8f9a-0b1c2d3e4f5a';
const at0700 = Date.parse('2026-12-16T07:00:00.000Z');
const at0712 = Date.parse('2026-12-16T07:12:00.000Z');

describe('the running device with PostgreSQL', () => {
  it('reads back the runs that the phone saved, and then the laptop after "Run here"', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.210');
    const morning = toSavedRun(morningRunId, 'Morning', '2026-12-16T07:00:00.000Z');
    const phone = {
      deviceId: phoneId,
      takenAt: at0700,
      savedAt: at0700,
      runs: [morning],
      background: [],
    };
    const laptop = {
      deviceId: laptopId,
      takenAt: at0712,
      savedAt: at0712,
      runs: [morning],
      background: [],
    };

    await client.put('/api/running-device').send(phone);
    const afterPhone = await client.get('/api/running-device');
    await client.put('/api/running-device').send(laptop);
    const afterLaptop = await client.get('/api/running-device');

    expect(afterPhone.body).toEqual({ runningDevice: phone });
    expect(afterLaptop.body).toEqual({ runningDevice: laptop });
  });

  it('reads back the task that the phone has in the background', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.213');
    const { runId, source, name, timeZone, steps } = toSavedRun(
      morningRunId,
      'Morning',
      '2026-12-16T07:00:00.000Z'
    );
    const wash = {
      id: `${runId}:laundry`,
      hostRunId: runId,
      origin: { runId, source, name, position: 0 },
      timeZone,
      steps: steps.map(step => ({ ...step, runsInBackground: true })),
      currentIndex: 0,
      startedAt: at0700,
      extendedMilliseconds: 0,
      extensions: [],
      endedAt: null,
      ends: [],
      skippedStepIds: [],
    };
    const phone = {
      deviceId: phoneId,
      takenAt: at0700,
      savedAt: at0712,
      runs: [],
      background: [wash],
    };

    await client.put('/api/running-device').send(phone);
    const { body } = await client.get('/api/running-device');

    expect(body).toEqual({ runningDevice: phone });
  });

  it('keeps the runs of both devices when they save at the same moment', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.211');
    const morning = toSavedRun(morningRunId, 'Morning', '2026-12-16T07:00:00.000Z');
    const errands = toSavedRun(errandsRunId, 'Errands', '2026-12-16T07:12:00.000Z');
    const phone = {
      deviceId: phoneId,
      takenAt: at0700,
      savedAt: at0712,
      runs: [morning],
      background: [],
    };
    const laptop = {
      deviceId: laptopId,
      takenAt: at0712,
      savedAt: at0712,
      runs: [errands],
      background: [],
    };

    await Promise.all([
      client.put('/api/running-device').send(phone),
      client.put('/api/running-device').send(laptop),
    ]);
    const { body } = await client.get('/api/running-device');

    expect(body.runningDevice.deviceId).toBe(laptopId);
    expect(body.runningDevice.runs).toEqual([
      expect.objectContaining({ name: 'Morning', pausedAt: at0712 }),
      expect.objectContaining({ name: 'Errands', pausedAt: null }),
    ]);
  });

  it('reads the one group of each step that an older app version saved as a list of groups', async () => {
    const userId = await createTestUser();
    const morning = toSavedRun(morningRunId, 'Morning', '2026-12-16T07:00:00.000Z');
    const round = {
      id: 'round',
      name: 'Round',
      roundNumber: 2,
      roundCount: 8,
      estimateSeconds: 40,
    };
    const steps = morning.steps.map(({ groups: _groups, ...step }) => ({ ...step, group: round }));
    const { runId, source, name, timeZone } = morning;
    const wash = {
      id: `${runId}:wash`,
      hostRunId: runId,
      origin: { runId, source, name, position: 0 },
      timeZone,
      steps,
      currentIndex: 0,
      startedAt: at0700,
      extendedMilliseconds: 0,
      extensions: [],
      endedAt: null,
      ends: [],
      skippedStepIds: [],
    };
    const older = {
      deviceId: phoneId,
      takenAt: at0700,
      savedAt: at0712,
      runs: [{ ...morning, steps }],
      background: [wash],
    };

    const found = await createAppDatabaseClient().runAsUser({
      userId,
      run: async databaseTransaction => {
        await databaseTransaction.insert(runningDevice).values({ ...older, userId });
        return new RunningDeviceRepository({ databaseTransaction }).findRunningDevices(userId);
      },
    });

    const current = morning.steps.map(step => ({ ...step, groups: [round] }));
    expect(found).toEqual([
      {
        ...older,
        runs: [{ ...morning, steps: current }],
        background: [{ ...wash, steps: current }],
      },
    ]);
  });

  it('does not show the runs of another user', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.212');
    const stranger = await signUpAgent(app, '203.0.113.213');
    const morning = toSavedRun(morningRunId, 'Morning', '2026-12-16T07:00:00.000Z');
    const phone = {
      deviceId: phoneId,
      takenAt: at0700,
      savedAt: at0700,
      runs: [morning],
      background: [],
    };

    await client.put('/api/running-device').send(phone);
    const read = await stranger.get('/api/running-device');

    expect(read.body).toEqual({ runningDevice: null });
  });

  it('records the end of a run once when the phone and the laptop both ended it', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.214');
    const run = {
      runId: morningRunId,
      routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
      routineName: 'Morning',
      outcome: 'complete',
    };
    const stepRun = {
      taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
      stepId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
      startedAt: '2026-12-16T07:00:00.000Z',
      estimateSeconds: 300,
      realSeconds: 300,
      outcome: 'done',
    };
    const phoneEnd = { ...run, endedAt: '2026-12-16T07:05:00.000Z', stepRuns: [stepRun] };
    const laterRun = { ...stepRun, startedAt: '2026-12-16T07:20:00.000Z' };
    const laptopEnd = {
      ...run,
      endedAt: '2026-12-16T07:25:00.000Z',
      stepRuns: [stepRun, laterRun],
    };

    await client.post('/api/activity-log/routine-runs/end').send(phoneEnd);
    await client.post('/api/activity-log/routine-runs/end').send(laptopEnd);
    const log = await client.get('/api/activity-log');

    const events = log.body.map(({ eventType }: { eventType: string }) => eventType);
    expect(events).toEqual(['run', 'runEnded']);
  });
});
