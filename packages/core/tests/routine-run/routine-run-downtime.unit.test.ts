import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState } from '../../src/routine-run/routine-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import {
  reopenKeptRun,
  startKeptRun,
  toRunStore,
  waitingForDone,
} from '../_fixtures/routine-run/routine-run';
import { toTabata, toTexts } from '../_fixtures/routine-run/tabata';

const eventMemory = { blocks: [], toldEventIds: [] };

const SECOND = 1000;
const MINUTE = 60 * SECOND;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T07:05:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a run across app downtime', () => {
  it('shows Pack gym bag 15 min over time after the app was closed from 07:05 to 07:40, with Shower and Dishes done', async () => {
    vi.setSystemTime(new Date('2026-12-16T07:00:00.000Z'));
    const runStore = toRunStore();
    const { actor } = startKeptRun(
      [
        toTask('Shower', 10 * 60),
        toTask('Dishes', 10 * 60),
        waitingForDone(toTask('Pack gym bag', 5 * 60)),
      ],
      runStore
    );
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    actor.stop();
    vi.setSystemTime(new Date('2026-12-16T07:40:00.000Z'));

    const { actor: reopened, markStepDone } = reopenKeptRun(runStore);
    await vi.advanceTimersByTimeAsync(SECOND);
    const state = toRoutineRunState(reopened.getSnapshot());

    expect(state.steps[state.currentIndex]?.taskTitle).toBe('Pack gym bag');
    expect(state.isOvertime).toBe(true);
    expect(Date.now() - state.currentEndsAt).toBe(15 * MINUTE + SECOND);
    expect(markStepDone.mock.calls.map(([request]) => request)).toMatchObject([
      { doneAt: '2026-12-16T07:10:00.000Z', timeSpentSeconds: 600 },
      { doneAt: '2026-12-16T07:20:00.000Z', timeSpentSeconds: 600 },
    ]);
    reopened.stop();
  });

  it('gives Stretch 10 of 45 min when the battery is empty from 07:10 to 07:40', async () => {
    const runStore = toRunStore();
    const { actor } = startKeptRun([toTask('Stretch', 45 * 60)], runStore);
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    actor.stop();
    vi.setSystemTime(new Date('2026-12-16T07:40:00.000Z'));

    const { actor: reopened } = reopenKeptRun(runStore);
    await vi.advanceTimersByTimeAsync(0);
    const state = toRoutineRunState(reopened.getSnapshot());

    expect(state.phase).toBe('running');
    expect(state.steps[state.currentIndex]?.taskTitle).toBe('Stretch');
    expect(state.currentEndsAt - Date.now()).toBe(10 * MINUTE);
    reopened.stop();
  });

  it('plays Work of round 5 of 8 when the app was closed during round 3', async () => {
    vi.setSystemTime(new Date('2026-12-16T07:00:00.000Z'));
    const runStore = toRunStore();
    const { actor } = startKeptRun([toTabata(8, { work: 0, rest: 0 })], runStore);
    await vi.advanceTimersByTimeAsync(70 * SECOND);
    const atClose = toRoutineRunState(actor.getSnapshot());
    actor.stop();
    vi.setSystemTime(new Date('2026-12-16T07:02:05.000Z'));

    const { actor: reopened, markStepDone } = reopenKeptRun(runStore);
    await vi.advanceTimersByTimeAsync(SECOND);
    const state = toRoutineRunState(reopened.getSnapshot());

    expect(toTexts(atClose.steps)[atClose.currentIndex]).toBe('Work 3/8');
    expect(toTexts(state.steps)[state.currentIndex]).toBe('Work 5/8');
    expect(state.currentEndsAt - Date.now()).toBe(14 * SECOND);
    expect(markStepDone).toHaveBeenCalledTimes(4);
    reopened.stop();
  });

  it('completes the run at 07:20 when its last step ended while the app was closed', async () => {
    vi.setSystemTime(new Date('2026-12-16T07:00:00.000Z'));
    const runStore = toRunStore();
    const tasks = [toTask('Shower', 10 * 60), toTask('Dress', 10 * 60)];
    const { actor } = startKeptRun(tasks, runStore);
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.stop();
    vi.setSystemTime(new Date('2026-12-16T07:40:00.000Z'));

    const { actor: reopened, runLogApi } = reopenKeptRun(runStore);
    await vi.advanceTimersByTimeAsync(SECOND);

    expect(toRoutineRunState(reopened.getSnapshot()).phase).toBe('complete');
    expect(runLogApi.recordRunEnd.mock.calls).toMatchObject([
      [{ outcome: 'complete', endedAt: '2026-12-16T07:20:00.000Z' }],
    ]);
    reopened.stop();
  });

  it('ends a pause of 30 min at 14:40 while the app is closed, and Fold has 5 min left at 14:45', async () => {
    vi.setSystemTime(new Date('2026-12-16T14:00:00.000Z'));
    const runStore = toRunStore();
    const { actor } = startKeptRun([toTask('Fold', 20 * 60)], runStore);
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    actor.send({ type: 'paused', lengthSeconds: 30 * 60 });
    actor.stop();
    vi.setSystemTime(new Date('2026-12-16T14:45:00.000Z'));

    const { actor: reopened } = reopenKeptRun(runStore);
    await vi.advanceTimersByTimeAsync(0);
    const state = toRoutineRunState(reopened.getSnapshot());

    expect(state.phase).toBe('running');
    expect(state.currentEndsAt - Date.now()).toBe(5 * MINUTE);
    reopened.stop();
  });

  it('keeps Dishes paused with 6 min left after a pause and 20 min of downtime', async () => {
    const runStore = toRunStore();
    const { actor } = startKeptRun([toTask('Dishes', 10 * 60)], runStore);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);
    actor.send({ type: 'paused' });
    actor.stop();
    await vi.advanceTimersByTimeAsync(20 * MINUTE);

    const { actor: reopened } = reopenKeptRun(runStore);
    await vi.advanceTimersByTimeAsync(0);
    const paused = toRoutineRunState(reopened.getSnapshot());
    reopened.send({ type: 'resumed' });
    const resumed = toRoutineRunState(reopened.getSnapshot());

    expect(paused.phase).toBe('paused');
    expect(paused.currentEndsAt - (paused.pausedAt ?? 0)).toBe(6 * MINUTE);
    expect(resumed.phase).toBe('running');
    expect(resumed.currentEndsAt - Date.now()).toBe(6 * MINUTE);
    reopened.stop();
  });

  it('shows Pack gym bag at +12:15 overtime when the app was closed for 10 min at +2:15', async () => {
    const runStore = toRunStore();
    const task = waitingForDone(toTask('Pack gym bag', 5 * 60));
    const { actor } = startKeptRun([task], runStore);
    await vi.advanceTimersByTimeAsync(7 * MINUTE + 15 * SECOND);
    actor.stop();
    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    const { actor: reopened } = reopenKeptRun(runStore);
    await vi.advanceTimersByTimeAsync(0);
    const state = toRoutineRunState(reopened.getSnapshot());

    expect(state.phase).toBe('running');
    expect(state.isOvertime).toBe(true);
    expect(Date.now() - state.currentEndsAt).toBe(12 * MINUTE + 15 * SECOND);
    reopened.stop();
  });

  it('gives Shower 3 of 10 min when the session ends at 08:02 and the sign-in is at 08:07', async () => {
    vi.setSystemTime(new Date('2026-12-16T08:00:00.000Z'));
    const runStore = toRunStore();
    const { actor } = startKeptRun([toTask('Shower', 10 * 60)], runStore);
    await vi.advanceTimersByTimeAsync(2 * MINUTE);

    actor.send({ type: 'closed' });
    vi.setSystemTime(new Date('2026-12-16T08:07:00.000Z'));
    const signedOut = toRoutineRunState(actor.getSnapshot());
    actor.send({ type: 'opened' });
    await vi.advanceTimersByTimeAsync(0);
    const state = toRoutineRunState(actor.getSnapshot());

    expect(signedOut.phase).toBe('loading');
    expect(state.phase).toBe('running');
    expect(state.currentEndsAt - Date.now()).toBe(3 * MINUTE);
    actor.stop();
  });

  it('records the run start once when the run comes back after a reload', async () => {
    const runStore = toRunStore();
    const { actor, runLogApi } = startKeptRun([toTask('Shower', 5 * 60)], runStore);
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.stop();

    const { actor: reopened, runLogApi: reopenedLog } = reopenKeptRun(runStore);
    await vi.advanceTimersByTimeAsync(0);

    expect(runLogApi.recordRunStart).toHaveBeenCalledTimes(1);
    expect(reopenedLog.recordRunStart).not.toHaveBeenCalled();
    reopened.stop();
  });

  it('removes the kept run when Shower completes, so nothing comes back after a reload', async () => {
    const runStore = toRunStore();
    const { actor, runLogApi } = startKeptRun([toTask('Shower', 5 * 60)], runStore);
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    actor.stop();

    const { actor: reopened } = reopenKeptRun(runStore);
    await vi.advanceTimersByTimeAsync(0);

    expect(runLogApi.recordRunEnd.mock.calls[0]?.[0]).toMatchObject({ outcome: 'complete' });
    expect(runStore.removeRun).toHaveBeenCalledTimes(1);
    expect(toRoutineRunState(reopened.getSnapshot()).phase).toBe('idle');
    reopened.stop();
  });

  it('removes the kept run when the run is stopped', async () => {
    const runStore = toRunStore();
    const { actor, runLogApi } = startKeptRun([toTask('Shower', 5 * 60)], runStore);
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'paused' });
    actor.send({ type: 'stopConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(runLogApi.recordRunEnd.mock.calls[0]?.[0]).toMatchObject({ outcome: 'incomplete' });
    expect(await runStore.readRuns()).toEqual({
      runs: [],
      background: [],
      eventMemory,
      elsewhere: null,
    });
    actor.stop();
  });
});
