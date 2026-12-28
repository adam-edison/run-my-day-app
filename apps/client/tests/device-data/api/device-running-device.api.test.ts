import { describe, expect, it } from 'vitest';

import { DeviceRunStoreClient } from '../../../src/device-data/api/device-run-store.client';
import { deviceRun } from '../../../src/device-data/device-data.schema';
import {
  createDeviceDatabase,
  migrateDeviceDatabase,
} from '../../_fixtures/device-data/device-database';
import {
  acceptWaitingEntries,
  openDeviceRun,
  readWaitingRunSaves,
} from '../../_fixtures/device-data/device-run';
import { toSavedRun } from '../../_fixtures/routine-run/saved-run';

const morningRunId = '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a';
const eveningRunId = '1d2e3f4a-5b6c-4d7e-8f9a-0b1c2d3e4f5a';
const laptopId = 'd1b2c3d4-0000-4000-8000-000000000002';

describe('the running device on SQLite', () => {
  it('keeps one waiting save with every run, also after a third save offline', async () => {
    const { runs, outbox } = await openDeviceRun();
    const morning = toSavedRun(morningRunId, 'Morning routine');
    const evening = toSavedRun(eveningRunId, 'Evening routine');
    const later = { ...evening, savedAt: Date.parse('2026-12-16T07:01:30.000Z') };

    await runs.saveRun(morning);
    await runs.saveRun(evening);
    await runs.saveRun(later);

    const saves = readWaitingRunSaves(outbox);
    expect(saves).toHaveLength(1);
    expect(saves[0]?.runs).toHaveLength(2);
    expect(saves[0]?.runs).toEqual(expect.arrayContaining([morning, later]));
  });

  it('sends the end of a run before the save without that run', async () => {
    const { runs, outbox } = await openDeviceRun();
    const run = toSavedRun(morningRunId, 'Morning routine');
    const { runId, routineId, routineName } = run;
    await runs.saveRun(run);

    await runs.recordRunEnd({
      runId,
      routineId,
      routineName,
      endedAt: '2026-12-16T07:05:00.000Z',
      outcome: 'complete',
      stepRuns: [],
      pauseChanges: [],
      extensions: [],
    });
    await runs.removeRun(runId);

    const types = outbox.readQueuedEntries().map(({ change }) => change.type);
    expect(types).toEqual(['recordRunEnd', 'saveRunningDevice']);
    expect(readWaitingRunSaves(outbox)[0]?.runs).toEqual([]);
  });

  it('holds no run after the laptop took over, and saves nothing until it takes the run back', async () => {
    const { runs, outbox, runStore } = await openDeviceRun();
    const run = toSavedRun(morningRunId, 'Morning routine');
    const takenAt = Date.parse('2027-01-10T07:00:00.000Z');
    const laptop = { deviceId: laptopId, takenAt, savedAt: takenAt, runs: [run] };

    runStore.followServer(laptop);
    await runs.saveRun(run);
    const whileElsewhere = await runs.readRuns();
    const savesWhileElsewhere = readWaitingRunSaves(outbox);
    await runs.takeRuns(Date.parse('2026-12-16T08:00:00.000Z'));

    expect(whileElsewhere).toEqual({ runs: [], elsewhere: laptop });
    expect(savesWhileElsewhere).toEqual([]);
    expect(await runs.readRuns()).toEqual({ runs: [run], elsewhere: null });
    expect(readWaitingRunSaves(outbox)).toMatchObject([{ takenAt: takenAt + 1, runs: [run] }]);
  });

  it('ignores the runs of the server while a save of this device waits', async () => {
    const { runs, runStore } = await openDeviceRun();
    const run = toSavedRun(morningRunId, 'Morning routine');
    const takenAt = Date.parse('2027-01-10T07:00:00.000Z');
    await runs.saveRun(run);

    runStore.followServer({ deviceId: laptopId, takenAt, savedAt: takenAt, runs: [] });

    expect(await runs.readRuns()).toEqual({ runs: [run], elsewhere: null });
  });

  it('adds the paused run that the server joined from another device', async () => {
    const { runs, outbox, runStore } = await openDeviceRun();
    const evening = toSavedRun(eveningRunId, 'Evening routine');
    const pausedAt = Date.parse('2026-12-16T07:02:00.000Z');
    const morning = { ...toSavedRun(morningRunId, 'Morning routine'), pausedAt };
    await runs.saveRun(evening);
    const [saved] = readWaitingRunSaves(outbox);
    acceptWaitingEntries(outbox);

    runStore.followServer({ ...saved!, runs: [morning, evening] });

    const { runs: joined, elsewhere } = await runs.readRuns();
    expect(joined).toHaveLength(2);
    expect(joined).toEqual(expect.arrayContaining([morning, evening]));
    expect(elsewhere).toBeNull();
  });

  it('keeps an ended run away when an older answer of the server still holds it', async () => {
    const { runs, outbox, runStore } = await openDeviceRun();
    await runs.saveRun(toSavedRun(morningRunId, 'Morning routine'));
    const [olderAnswer] = readWaitingRunSaves(outbox);
    await runs.removeRun(morningRunId);
    acceptWaitingEntries(outbox);

    runStore.followServer(olderAnswer!);

    expect(await runs.readRuns()).toEqual({ runs: [], elsewhere: null });
  });

  it('keeps a run of an older app version, and counts its start as the moment this device took over', async () => {
    const database = createDeviceDatabase();
    const run = toSavedRun(morningRunId, 'Morning routine');
    await migrateDeviceDatabase(database, 12);
    database.insert(deviceRun).values({ id: run.runId, run }).run();

    await migrateDeviceDatabase(database);
    const store = new DeviceRunStoreClient(database);
    const earlier = Date.parse('2026-12-16T06:59:59.000Z');
    store.followServer({ deviceId: laptopId, takenAt: earlier, savedAt: earlier, runs: [] });
    const afterEarlierStart = store.readRuns();
    const later = Date.parse('2026-12-16T07:00:01.000Z');
    const laptop = { deviceId: laptopId, takenAt: later, savedAt: later, runs: [] };
    store.followServer(laptop);

    expect(afterEarlierStart).toEqual({ runs: [run], elsewhere: null });
    expect(store.readRuns()).toEqual({ runs: [], elsewhere: laptop });
  });
});
