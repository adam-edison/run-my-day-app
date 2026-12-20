import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState } from '../../src/routine-run/routine-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { startStoppableRun, waitingForDone } from '../_fixtures/routine-run/routine-run';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('pausing a run', () => {
  it('pauses Dishes, 10 min, at 4 min for 6 min, and resumes with 6 min left and 4 min counted', async () => {
    const { actor, markStepDone } = startStoppableRun([toTask('Dishes', 10 * 60)]);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);

    actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(6 * MINUTE);
    const paused = toRoutineRunState(actor.getSnapshot());
    actor.send({ type: 'resumed' });
    const resumed = toRoutineRunState(actor.getSnapshot());
    const leftAtResume = resumed.currentEndsAt - Date.now();
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(paused.phase).toBe('paused');
    expect(paused.currentEndsAt - (paused.pausedAt ?? 0)).toBe(6 * MINUTE);
    expect(resumed.phase).toBe('running');
    expect(resumed.pausedAt).toBeNull();
    expect(leftAtResume).toBe(6 * MINUTE);
    expect(markStepDone.mock.calls[0]?.[0].timeSpentSeconds).toBe(5 * 60);
    actor.stop();
  });

  it('completes Laundry, 40 min, at 15:10 when it starts at 14:00 and pauses from 14:10 to 14:40', async () => {
    vi.setSystemTime(new Date('2026-12-16T14:00:00.000Z'));
    const { actor, runLogApi } = startStoppableRun([
      toTask('Load washer', 15 * 60),
      toTask('Fold', 25 * 60),
    ]);
    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(30 * MINUTE);
    const paused = toRoutineRunState(actor.getSnapshot());
    actor.send({ type: 'resumed' });
    await vi.advanceTimersByTimeAsync(40 * MINUTE);

    expect(paused.phase).toBe('paused');
    expect(toRoutineRunState(actor.getSnapshot()).phase).toBe('complete');
    expect(runLogApi.recordRunEnd.mock.calls[0]?.[0]).toMatchObject({
      endedAt: '2026-12-16T15:10:00.000Z',
      outcome: 'complete',
    });
    actor.stop();
  });

  it('ends Shower with its 5 min when Pause is pressed 20 min in, before its late timer fires', async () => {
    const tasks = [toTask('Shower', 5 * 60), toTask('Dress', 60 * 60)];
    const { actor, markStepDone } = startStoppableRun(tasks);
    await vi.advanceTimersByTimeAsync(0);
    vi.setSystemTime(new Date('2026-12-16T12:20:00.000Z'));

    actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(0);
    const state = toRoutineRunState(actor.getSnapshot());

    expect(markStepDone.mock.calls[0]?.[0].timeSpentSeconds).toBe(5 * 60);
    expect(state.phase).toBe('running');
    expect(state.steps[state.currentIndex]?.taskTitle).toBe('Dress');
    actor.stop();
  });

  it('ends the pause and starts Counters at once when Dishes is confirmed done while paused', async () => {
    const tasks = [toTask('Dishes', 10 * 60), toTask('Counters', 5 * 60)];
    const { actor, markStepDone } = startStoppableRun(tasks);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);
    actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(6 * MINUTE);

    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    const state = toRoutineRunState(actor.getSnapshot());

    expect(markStepDone.mock.calls[0]?.[0].timeSpentSeconds).toBe(4 * 60);
    expect(state.phase).toBe('running');
    expect(state.steps[state.currentIndex]?.taskTitle).toBe('Counters');
    expect(state.currentEndsAt - Date.now()).toBe(5 * MINUTE);
    actor.stop();
  });

  it('keeps Pack gym bag at +2:15 overtime through a pause', async () => {
    const { actor } = startStoppableRun([waitingForDone(toTask('Pack gym bag', 5 * 60))]);
    await vi.advanceTimersByTimeAsync(7 * MINUTE + 15 * SECOND);

    actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    const paused = toRoutineRunState(actor.getSnapshot());
    actor.send({ type: 'resumed' });
    await vi.advanceTimersByTimeAsync(0);
    const resumed = toRoutineRunState(actor.getSnapshot());

    expect(paused.isOvertime).toBe(true);
    expect((paused.pausedAt ?? 0) - paused.currentEndsAt).toBe(2 * MINUTE + 15 * SECOND);
    expect(resumed.isOvertime).toBe(true);
    expect(Date.now() - resumed.currentEndsAt).toBe(2 * MINUTE + 15 * SECOND);
    actor.stop();
  });
});
