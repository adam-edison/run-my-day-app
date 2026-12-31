import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { toSavedRun } from '../_fixtures/running-device/saved-run';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

const emptyMemory = { earlyStepEnds: [], eventMemory: { blocks: [], toldEventIds: [] } };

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
      ...emptyMemory,
    };
    const laptop = {
      deviceId: laptopId,
      takenAt: at0712,
      savedAt: at0712,
      runs: [morning],
      background: [],
      ...emptyMemory,
    };

    await client.put('/api/running-device').send(phone);
    const afterPhone = await client.get('/api/running-device');
    await client.put('/api/running-device').send(laptop);
    const afterLaptop = await client.get('/api/running-device');

    expect(afterPhone.body).toEqual({ runningDevice: phone });
    expect(afterLaptop.body).toEqual({ runningDevice: laptop });
  });

  it('reads back the task that the phone has in the background, and the step that you ended early', async () => {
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
      earlyStepEnds: [{ taskKey: `${runId}:dishes`, stepIndex: 0, endsAt: at0712 + 60_000 }],
      eventMemory: emptyMemory.eventMemory,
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
      ...emptyMemory,
    };
    const laptop = {
      deviceId: laptopId,
      takenAt: at0712,
      savedAt: at0712,
      runs: [errands],
      background: [],
      ...emptyMemory,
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

  it('reads back the events whose block started on the phone', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.215');
    const progress = {
      position: 1,
      hasPassPlayed: true,
      playCount: 1,
      entryRun: null,
      completedTaskIds: ['4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f'],
      outTaskIds: [],
      skippedLoops: [],
      stoppedTasks: [],
    };
    const morning = {
      eventId: 'morning-event',
      blockId: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
      blockName: 'Morning',
      endsAt: at0712,
      runId: morningRunId,
      state: 'finished',
      hasRun: true,
      play: { plan: { isRepeating: false, entries: [] }, progress },
    };
    const phone = {
      deviceId: phoneId,
      takenAt: at0700,
      savedAt: at0712,
      runs: [],
      background: [],
      earlyStepEnds: [],
      eventMemory: { blocks: [morning], toldEventIds: ['dentist-event'] },
    };

    await client.put('/api/running-device').send(phone);
    const { body } = await client.get('/api/running-device');

    expect(body).toEqual({ runningDevice: phone });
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
      ...emptyMemory,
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
      pausedSeconds: 0,
      addedSeconds: 0,
      place: {
        position: 0,
        entryKey: '0:entry',
        routines: [],
        groups: [],
        loopNumber: 1,
        loopCount: 1,
      },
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
