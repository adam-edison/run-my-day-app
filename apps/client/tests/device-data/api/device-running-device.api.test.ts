import { describe, expect, it } from 'vitest';

import { DeviceRunStoreClient } from '../../../src/device-data/api/device-run-store.client';
import { deviceRun } from '../../../src/device-data/device-data.schema';
import {
  createDeviceDatabase,
  migrateDeviceDatabase,
  openDeviceDatabase,
} from '../../_fixtures/device-data/device-database';
import {
  acceptWaitingEntries,
  openDeviceRun,
  countWaitingRunSaves,
  toBackgroundTask,
} from '../../_fixtures/device-data/device-run';
import { toSavedRun } from '../../_fixtures/routine-run/saved-run';

const eventMemory = { blocks: [], toldEventIds: [] };
const noRuns = { runs: [], background: [], eventMemory };

const morningRunId = '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a';
const eveningRunId = '1d2e3f4a-5b6c-4d7e-8f9a-0b1c2d3e4f5a';
const laptopId = 'd1b2c3d4-0000-4000-8000-000000000002';

describe('the running device on SQLite', () => {
  it('keeps one waiting save with every run, also after a third save offline', async () => {
    const { runs, outbox, runStore } = await openDeviceRun();
    const morning = toSavedRun(morningRunId, 'Morning routine');
    const evening = toSavedRun(eveningRunId, 'Evening routine');
    const later = { ...evening, savedAt: Date.parse('2026-12-16T07:01:30.000Z') };

    await runs.saveRun(morning);
    await runs.saveRun(evening);
    await runs.saveRun(later);

    const { runs: sent } = runStore.readRunningDevice();
    expect(countWaitingRunSaves(outbox)).toBe(1);
    expect(sent).toHaveLength(2);
    expect(sent).toEqual(expect.arrayContaining([morning, later]));
  });

  it('sends the end of a run before the save without that run', async () => {
    const { runs, outbox, runStore } = await openDeviceRun();
    const run = toSavedRun(morningRunId, 'Morning routine');
    const { runId, source, name: routineName } = run;
    await runs.saveRun(run);

    await runs.recordRunEnd({
      runId,
      routineId: source.id,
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
    expect(runStore.readRunningDevice().runs).toEqual([]);
  });

  it('holds no run after the laptop took over, and saves nothing until it takes the run back', async () => {
    const { runs, outbox, runStore } = await openDeviceRun();
    const run = toSavedRun(morningRunId, 'Morning routine');
    const takenAt = Date.parse('2027-01-10T07:00:00.000Z');
    const laptop = {
      deviceId: laptopId,
      takenAt,
      savedAt: takenAt,
      runs: [run],
      background: [],
      eventMemory,
    };

    runStore.followServer(laptop);
    await runs.saveRun(run);
    const whileElsewhere = await runs.readRuns();
    const savesWhileElsewhere = countWaitingRunSaves(outbox);
    await runs.takeRuns(Date.parse('2026-12-16T08:00:00.000Z'));

    expect(whileElsewhere).toEqual({ ...noRuns, elsewhere: laptop });
    expect(savesWhileElsewhere).toBe(0);
    expect(await runs.readRuns()).toEqual({ ...noRuns, runs: [run], elsewhere: null });
    expect(countWaitingRunSaves(outbox)).toBe(1);
    expect(runStore.readRunningDevice()).toMatchObject({ takenAt: takenAt + 1, runs: [run] });
  });

  it('takes over the background task of the laptop, and changes no task before that', async () => {
    const { runs, outbox, runStore } = await openDeviceRun();
    const wash = toBackgroundTask('laundry', 'Wash');
    const takenAt = Date.parse('2026-12-16T09:10:00.000Z');
    const laptop = {
      deviceId: laptopId,
      takenAt,
      savedAt: takenAt,
      runs: [],
      background: [wash],
      eventMemory,
    };

    runStore.followServer(laptop);
    await runs.saveBackgroundTasks([]);
    const whileElsewhere = await runs.readRuns();
    const savesWhileElsewhere = countWaitingRunSaves(outbox);
    await runs.takeRuns(Date.parse('2026-12-16T09:20:00.000Z'));

    expect(whileElsewhere).toEqual({ ...noRuns, elsewhere: laptop });
    expect(savesWhileElsewhere).toBe(0);
    expect(await runs.readRuns()).toEqual({
      runs: [],
      background: [wash],
      eventMemory,
      elsewhere: null,
    });
    expect(runStore.readRunningDevice().background).toEqual([wash]);
  });

  it('queues one save for a changed background task, and none for the same tasks again', async () => {
    const { runs, outbox } = await openDeviceRun();
    const wash = toBackgroundTask('laundry', 'Wash');

    await runs.saveBackgroundTasks([wash]);
    const savesAfterChange = countWaitingRunSaves(outbox);
    acceptWaitingEntries(outbox);
    await runs.saveBackgroundTasks([wash]);

    expect(savesAfterChange).toBe(1);
    expect(countWaitingRunSaves(outbox)).toBe(0);
  });

  it('ignores the runs of the server while a save of this device waits', async () => {
    const { runs, runStore } = await openDeviceRun();
    const run = toSavedRun(morningRunId, 'Morning routine');
    const takenAt = Date.parse('2027-01-10T07:00:00.000Z');
    await runs.saveRun(run);

    runStore.followServer({
      deviceId: laptopId,
      takenAt,
      savedAt: takenAt,
      ...noRuns,
    });

    expect(await runs.readRuns()).toEqual({ ...noRuns, runs: [run], elsewhere: null });
  });

  it('adds the paused run that the server joined from another device', async () => {
    const { runs, outbox, runStore } = await openDeviceRun();
    const evening = toSavedRun(eveningRunId, 'Evening routine');
    const pausedAt = Date.parse('2026-12-16T07:02:00.000Z');
    const morning = { ...toSavedRun(morningRunId, 'Morning routine'), pausedAt };
    await runs.saveRun(evening);
    const saved = runStore.readRunningDevice();
    acceptWaitingEntries(outbox);

    runStore.followServer({ ...saved, runs: [morning, evening] });

    const { runs: joined, elsewhere } = await runs.readRuns();
    expect(joined).toHaveLength(2);
    expect(joined).toEqual(expect.arrayContaining([morning, evening]));
    expect(elsewhere).toBeNull();
  });

  it('keeps an ended run away when an older answer of the server still holds it', async () => {
    const { runs, outbox, runStore } = await openDeviceRun();
    await runs.saveRun(toSavedRun(morningRunId, 'Morning routine'));
    const olderAnswer = runStore.readRunningDevice();
    await runs.removeRun(morningRunId);
    acceptWaitingEntries(outbox);

    runStore.followServer(olderAnswer);

    expect(await runs.readRuns()).toEqual({ ...noRuns, elsewhere: null });
  });

  it('keeps a run of an older app version, and counts its start as the moment this device took over', async () => {
    const database = createDeviceDatabase();
    const run = toSavedRun(morningRunId, 'Morning routine');
    const { source, name, ...contents } = run;
    const olderRun = { ...contents, routineId: source.id, routineName: name };
    await migrateDeviceDatabase(database, 16);
    database.insert(deviceRun).values({ id: run.runId, run: olderRun }).run();

    await migrateDeviceDatabase(database);
    const store = new DeviceRunStoreClient(database);
    const earlier = Date.parse('2026-12-16T06:59:59.000Z');
    store.followServer({
      deviceId: laptopId,
      takenAt: earlier,
      savedAt: earlier,
      ...noRuns,
    });
    const afterEarlierStart = store.readRuns();
    const later = Date.parse('2026-12-16T07:00:01.000Z');
    const laptop = {
      deviceId: laptopId,
      takenAt: later,
      savedAt: later,
      ...noRuns,
    };
    store.followServer(laptop);

    expect(afterEarlierStart).toEqual({ ...noRuns, runs: [run], elsewhere: null });
    expect(store.readRuns()).toEqual({ ...noRuns, elsewhere: laptop });
  });

  it('reads back a run of 2 million characters after a restart, without a read above 1 MB', async () => {
    const reads: number[] = [];
    const database = await openDeviceDatabase((_sql, _rowCount, characters) =>
      reads.push(characters)
    );
    const run = toSavedRun(morningRunId, 'Morning routine');
    const [step] = run.steps;
    const steps = Array.from({ length: 4000 }, (_, index) => ({
      ...step!,
      stepTitle: `${index} “Squats” ${'with a slow count '.repeat(14)}`,
    }));
    const longRun = { ...run, steps };
    const store = new DeviceRunStoreClient(database);

    store.saveRun(longRun, { changeId: 'first-change', now: longRun.savedAt });
    const { runs } = new DeviceRunStoreClient(database).readRuns();

    expect(JSON.stringify(longRun).length).toBeGreaterThan(2_000_000);
    expect(runs).toEqual([longRun]);
    expect(Math.max(...reads)).toBeGreaterThan(50_000);
    expect(Math.max(...reads)).toBeLessThan(500_000);
  });
});
