import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState } from '../../src/routine-run/routine-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import {
  reopenKeptRun,
  startKeptRun,
  toRunStore,
  waitingForDone,
} from '../_fixtures/routine-run/routine-run';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T07:05:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a run across app downtime', () => {
  it('resumes Stretch with 5 min elapsed when the app is down from 07:10 to 07:40', async () => {
    const runStore = toRunStore();
    const { actor } = startKeptRun([toTask('Stretch', 10 * 60)], runStore);
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    actor.send({ type: 'pageHidden' });
    actor.stop();
    vi.setSystemTime(new Date('2026-12-16T07:40:00.000Z'));

    const { actor: reopened } = reopenKeptRun(runStore);
    await vi.advanceTimersByTimeAsync(0);
    const state = toRoutineRunState(reopened.getSnapshot());

    expect(state.phase).toBe('running');
    expect(state.steps[state.currentIndex]?.taskTitle).toBe('Stretch');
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

  it('counts only the 30 s saves when the app stops 50 s after Shower starts, without a page-hidden save', async () => {
    const runStore = toRunStore();
    const { actor } = startKeptRun([toTask('Shower', 5 * 60)], runStore);
    await vi.advanceTimersByTimeAsync(50 * SECOND);
    actor.stop();
    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    const { actor: reopened } = reopenKeptRun(runStore);
    await vi.advanceTimersByTimeAsync(0);
    const state = toRoutineRunState(reopened.getSnapshot());

    expect(state.currentEndsAt - Date.now()).toBe(4 * MINUTE + 30 * SECOND);
    reopened.stop();
  });

  it('keeps Pack gym bag at +2:15 overtime across a reload 10 min later', async () => {
    const runStore = toRunStore();
    const task = waitingForDone(toTask('Pack gym bag', 5 * 60));
    const { actor } = startKeptRun([task], runStore);
    await vi.advanceTimersByTimeAsync(7 * MINUTE + 15 * SECOND);
    actor.send({ type: 'pageHidden' });
    actor.stop();
    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    const { actor: reopened } = reopenKeptRun(runStore);
    await vi.advanceTimersByTimeAsync(0);
    const state = toRoutineRunState(reopened.getSnapshot());

    expect(state.phase).toBe('running');
    expect(state.isOvertime).toBe(true);
    expect(Date.now() - state.currentEndsAt).toBe(2 * MINUTE + 15 * SECOND);
    reopened.stop();
  });

  it('resumes Shower with 2 min elapsed when the session ends at 08:02 and the sign-in is at 08:07', async () => {
    vi.setSystemTime(new Date('2026-12-16T08:00:00.000Z'));
    const runStore = toRunStore();
    const { actor } = startKeptRun([toTask('Shower', 5 * 60)], runStore);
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
    actor.send({ type: 'pageHidden' });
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
    expect(await runStore.readRuns()).toEqual([]);
    actor.stop();
  });

  it('keeps showing Morning routine when Evening routine is requested during the run', async () => {
    const runStore = toRunStore();
    const { actor } = startKeptRun([toTask('Shower', 5 * 60)], runStore);
    await vi.advanceTimersByTimeAsync(MINUTE);
    const { routineId } = toRoutineRunState(actor.getSnapshot());

    actor.send({
      type: 'runRequested',
      routineId: '0c1d2e3f-4a5b-4c6d-8e7f-9a0b1c2d3e4f',
      runId: '1d2e3f4a-5b6c-4d7e-8f9a-0b1c2d3e4f5a',
    });
    await vi.advanceTimersByTimeAsync(0);
    const state = toRoutineRunState(actor.getSnapshot());

    expect(state.phase).toBe('running');
    expect(state.routineId).toBe(routineId);
    expect(state.routineName).toBe('Morning routine');
    actor.stop();
  });
});
