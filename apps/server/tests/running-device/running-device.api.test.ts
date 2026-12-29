import { describe, expect, it, vi } from 'vitest';

import { openDevice, startListeningServer } from '../_fixtures/device-sync/listening-server';
import { toSavedRun } from '../_fixtures/running-device/saved-run';
import { openTaskApi } from '../_fixtures/task/task-api';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const phoneId = 'd1b2c3d4-0000-4000-8000-000000000001';
const laptopId = 'd1b2c3d4-0000-4000-8000-000000000002';
const stretchRunId = '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a';
const laundryRunId = '1d2e3f4a-5b6c-4d7e-8f9a-0b1c2d3e4f5a';
const at0900 = Date.parse('2026-12-16T09:00:00.000Z');
const at0905 = Date.parse('2026-12-16T09:05:00.000Z');
const at0920 = Date.parse('2026-12-16T09:20:00.000Z');

describe('running device API', () => {
  it('has no running device before the first run', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');

    const read = await client.post('/rpc/runningDevice/read').send({ json: {} });

    expect(read.body.json).toEqual({ runningDevice: null });
  });

  it('keeps the laptop as the running device and pauses Stretch from 09:05, when the phone connects last', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const stretch = toSavedRun(stretchRunId, 'Stretch', '2026-12-16T09:00:00.000Z');
    const laundry = toSavedRun(laundryRunId, 'Laundry', '2026-12-16T09:05:00.000Z');
    const laptop = {
      deviceId: laptopId,
      takenAt: at0905,
      savedAt: at0920,
      runs: [laundry],
      background: [],
    };
    const phone = {
      deviceId: phoneId,
      takenAt: at0900,
      savedAt: at0920,
      runs: [stretch],
      background: [],
    };

    await client.post('/rpc/runningDevice/save').send({ json: laptop });
    await client.post('/rpc/runningDevice/save').send({ json: phone });
    const read = await client.post('/rpc/runningDevice/read').send({ json: {} });

    const { runningDevice } = read.body.json;
    expect(runningDevice).toMatchObject({ deviceId: laptopId, takenAt: at0905 });
    expect(runningDevice.runs).toEqual([
      expect.objectContaining({ name: 'Stretch', pausedAt: at0905 }),
      expect.objectContaining({ name: 'Laundry', pausedAt: null }),
    ]);
  });

  it('keeps the view, its limit, and its tasks in a run that has a task view', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const stretch = toSavedRun(stretchRunId, 'Stretch', '2026-12-16T09:00:00.000Z');
    const [step] = stretch.steps;
    const places = [
      {
        place: 0,
        routines: [],
        view: {
          id: '7a8b9c0d-1e2f-4a3b-8c4d-5e6f7a8b9c0d',
          filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
          sorts: [{ property: 'title' as const, direction: 'ascending' as const }],
          manualOrder: [],
          limit: { unit: 'minutes' as const, count: 25 },
        },
        tasks: [{ entryKey: 'first-entry', taskId: step!.taskId, steps: [step!], saves: [] }],
      },
    ];
    const phone = {
      deviceId: phoneId,
      takenAt: at0900,
      savedAt: at0905,
      runs: [{ ...stretch, places }],
      background: [],
    };

    const save = await client.post('/rpc/runningDevice/save').send({ json: phone });
    const read = await client.post('/rpc/runningDevice/read').send({ json: {} });

    expect(save.status).toBe(200);
    expect(read.body.json.runningDevice.runs).toEqual([{ ...stretch, places }]);
  });

  it('changes nothing when the same save arrives twice', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const stretch = toSavedRun(stretchRunId, 'Stretch', '2026-12-16T09:00:00.000Z');
    const phone = {
      deviceId: phoneId,
      takenAt: at0900,
      savedAt: at0905,
      runs: [stretch],
      background: [],
    };

    await client.post('/rpc/runningDevice/save').send({ json: phone });
    await client.post('/rpc/runningDevice/save').send({ json: phone });
    const read = await client.post('/rpc/runningDevice/read').send({ json: {} });

    expect(read.body.json).toEqual({ runningDevice: phone });
  });

  it('drops a run of the phone that has already ended', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const stretch = toSavedRun(stretchRunId, 'Stretch', '2026-12-16T09:00:00.000Z');
    const end = {
      runId: stretchRunId,
      routineId: stretch.source.id,
      routineName: 'Stretch',
      endedAt: '2026-12-16T09:10:00.000Z',
      outcome: 'complete',
      stepRuns: [],
    };
    const laptop = {
      deviceId: laptopId,
      takenAt: at0905,
      savedAt: at0920,
      runs: [],
      background: [],
    };
    const phone = {
      deviceId: phoneId,
      takenAt: at0900,
      savedAt: at0920,
      runs: [stretch],
      background: [],
    };

    await client.post('/rpc/activityLog/recordRunEnd').send({ json: end });
    await client.post('/rpc/runningDevice/save').send({ json: laptop });
    await client.post('/rpc/runningDevice/save').send({ json: phone });
    const read = await client.post('/rpc/runningDevice/read').send({ json: {} });

    expect(read.body.json).toEqual({ runningDevice: laptop });
  });

  it('drops the run of a step that has already ended', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const taskId = '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f';
    const stepId = '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a';
    const stamps = {
      ...toSavedRun(stretchRunId, 'Buy stamps', '2026-12-16T09:00:00.000Z'),
      source: { type: 'step', id: stepId, taskId },
    };
    const stepRun = {
      taskId,
      stepId,
      startedAt: '2026-12-16T09:00:00.000Z',
      estimateSeconds: 1800,
      realSeconds: 600,
      outcome: 'done',
    };
    const end = {
      runId: stretchRunId,
      taskId,
      stepId,
      endedAt: '2026-12-16T09:10:00.000Z',
      outcome: 'complete',
      doneStepCount: 1,
      stepRuns: [stepRun],
    };
    const laptop = {
      deviceId: laptopId,
      takenAt: at0905,
      savedAt: at0920,
      runs: [],
      background: [],
    };
    const phone = {
      deviceId: phoneId,
      takenAt: at0900,
      savedAt: at0920,
      runs: [stamps],
      background: [],
    };

    const recorded = await client.post('/rpc/activityLog/recordRunEnd').send({ json: end });
    await client.post('/rpc/runningDevice/save').send({ json: laptop });
    const saved = await client.post('/rpc/runningDevice/save').send({ json: phone });
    const read = await client.post('/rpc/runningDevice/read').send({ json: {} });

    expect([recorded.status, saved.status]).toEqual([200, 200]);
    expect(read.body.json).toEqual({ runningDevice: laptop });
  });

  it('refuses a save without a device', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');

    const save = await client
      .post('/rpc/runningDevice/save')
      .send({ json: { takenAt: at0900, savedAt: at0900, runs: [], background: [] } });

    expect(save.status).toBe(400);
  });

  it('tells the laptop about a save on the phone as a change of the runs', async () => {
    const origin = await startListeningServer();
    const phone = openDevice(origin, { userId, clientId: 'phone' });
    const laptop = openDevice(origin, { userId, clientId: 'laptop' });
    const signals = await laptop.watchChanges();

    await phone.send('runningDevice/save', {
      deviceId: phoneId,
      takenAt: at0900,
      savedAt: at0900,
      runs: [],
      background: [],
    });

    await vi.waitFor(() =>
      expect(signals).toEqual([{ type: 'alive' }, { type: 'changed', area: 'runs' }])
    );
  });
});
