import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState, toCurrentRun } from '../../src/routine-run/routine-run';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { toRunLines, toSavedByOlderApp } from '../_fixtures/routine-run/logged-run';
import { reopenKeptRun, startKeptRunOf, toRunStore } from '../_fixtures/routine-run/routine-run';

const eventMemory = { blocks: [], toldEventIds: [] };

const MINUTE = 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T08:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the run of a routine inside a routine, across a reload', () => {
  it('records the start of Cleaning routine once, and its end after the reload under the same run', async () => {
    const runStore = toRunStore();
    const morning = toRoutine('Morning routine', [
      toTask('Make bed', 5 * 60),
      toRoutine('Cleaning routine', [toTask('Wipe counter', 5 * 60)]),
    ]);
    const { actor, runLogApi } = startKeptRunOf(morning, runStore);
    await vi.advanceTimersByTimeAsync(6 * MINUTE);
    actor.stop();

    const { actor: reopened, runLogApi: reopenedLog } = reopenKeptRun(runStore);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);

    expect(toRunLines(runLogApi)).toEqual([
      '08:00 Morning routine started',
      '08:05 Cleaning routine started',
    ]);
    expect(toRunLines(reopenedLog)).toEqual([
      '08:10 Cleaning routine complete',
      '08:10 Morning routine complete',
    ]);
    expect(reopenedLog.recordRunEnd.mock.calls[0]?.[0].runId).toBe(
      runLogApi.recordRunStart.mock.calls[1]?.[0].runId
    );
    reopened.stop();
  });

  it('ends Cleaning routine at 08:05 while the app is closed, and Shower has 6 min left at 08:09', async () => {
    const runStore = toRunStore();
    const morning = toRoutine('Morning routine', [
      toRoutine('Cleaning routine', [toTask('Wipe counter', 5 * 60)]),
      toTask('Shower', 10 * 60),
    ]);
    const { actor } = startKeptRunOf(morning, runStore);
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.stop();
    vi.setSystemTime(new Date('2026-12-16T08:09:00.000Z'));

    const { actor: reopened, runLogApi } = reopenKeptRun(runStore);
    await vi.advanceTimersByTimeAsync(0);
    const state = toRoutineRunState(reopened.getSnapshot());

    expect(toRunLines(runLogApi)).toEqual(['08:05 Cleaning routine complete']);
    expect(state.steps[state.currentIndex]?.taskTitle).toBe('Shower');
    expect(state.currentEndsAt - Date.now()).toBe(6 * MINUTE);
    reopened.stop();
  });

  it('continues a run that an older app saved, and records no run of Cleaning routine', async () => {
    const runStore = toRunStore();
    const morning = toRoutine('Morning routine', [
      toRoutine('Cleaning routine', [toTask('Wipe counter', 5 * 60)]),
      toTask('Shower', 5 * 60),
    ]);
    const { actor } = startKeptRunOf(morning, runStore);
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.stop();
    const { runs: savedRuns } = await runStore.readRuns();
    const olderRuns = {
      runs: savedRuns.map(run => toCurrentRun(toSavedByOlderApp(run))),
      background: [],
      eventMemory,
      elsewhere: null,
    };
    runStore.readRuns.mockResolvedValue(olderRuns);
    runStore.readNewestRuns.mockResolvedValue(olderRuns);

    const { actor: reopened, runLogApi } = reopenKeptRun(runStore);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);
    const state = toRoutineRunState(reopened.getSnapshot());

    expect(state.steps[state.currentIndex]?.taskTitle).toBe('Shower');

    await vi.advanceTimersByTimeAsync(5 * MINUTE);

    expect(toRunLines(runLogApi)).toEqual(['08:10 Morning routine complete']);
    reopened.stop();
  });
});
