import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toPauseText, toRoutineRunState } from '../../src/routine-run/routine-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import {
  readEndText,
  startStoppableRun,
  waitingForDone,
} from '../_fixtures/routine-run/routine-run';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T09:56:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('pausing a run for a set length', () => {
  it('pauses Dishes at 10:00 for 10 minutes, and resumes it at 10:10 with 6 min left', async () => {
    const { actor } = startStoppableRun([toTask('Dishes', 10 * 60)]);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);

    actor.send({ type: 'paused', lengthSeconds: 600 });
    await vi.advanceTimersByTimeAsync(10 * MINUTE - SECOND);
    const paused = toRoutineRunState(actor.getSnapshot());
    const pauseText = toPauseText(paused, Date.now());
    await vi.advanceTimersByTimeAsync(SECOND);
    const resumed = toRoutineRunState(actor.getSnapshot());

    expect(paused.phase).toBe('paused');
    expect(pauseText).toBe('Paused, resumes in 0:01');
    expect(paused.currentEndsAt - (paused.pausedAt ?? 0)).toBe(6 * MINUTE);
    expect(new Date().toISOString()).toBe('2026-12-16T10:10:00.000Z');
    expect(resumed.phase).toBe('running');
    expect(resumed.pausedAt).toBeNull();
    expect(resumed.currentEndsAt - Date.now()).toBe(6 * MINUTE);
    actor.stop();
  });

  it('stays paused after 3 hours, and shows "Paused", when the pause has no length', async () => {
    const { actor } = startStoppableRun([toTask('Dishes', 10 * 60)]);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);

    actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(180 * MINUTE);
    const state = toRoutineRunState(actor.getSnapshot());

    expect(state.phase).toBe('paused');
    expect(toPauseText(state, Date.now())).toBe('Paused');
    actor.stop();
  });

  it('counts down the time until the run resumes, second by second, while the time left of Dishes stands still', async () => {
    const { actor } = startStoppableRun([toTask('Dishes', 10 * 60)]);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);

    actor.send({ type: 'paused', lengthSeconds: 5400 });
    const state = toRoutineRunState(actor.getSnapshot());
    const pausedAt = Date.now();

    expect(toPauseText(state, pausedAt)).toBe('Paused, resumes in 1:30:00');
    expect(toPauseText(state, pausedAt + SECOND)).toBe('Paused, resumes in 1:29:59');
    expect(toPauseText(state, pausedAt + 80 * MINUTE)).toBe('Paused, resumes in 10:00');
    expect(state.currentEndsAt - (state.pausedAt ?? 0)).toBe(6 * MINUTE);
    actor.stop();
  });

  it('shows 0:20 for a 20-second pause when the clock of the screen is a quarter of a second behind', async () => {
    const { actor } = startStoppableRun([toTask('Dishes', 10 * 60)]);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);

    actor.send({ type: 'paused', lengthSeconds: 20 });
    const state = toRoutineRunState(actor.getSnapshot());

    expect(toPauseText(state, Date.now() - 250)).toBe('Paused, resumes in 0:20');
    actor.stop();
  });

  it('moves the end time 5 min later during the first 5 min of a 10-minute pause', async () => {
    const { actor } = startStoppableRun([toTask('Dishes', 10 * 60)]);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);

    actor.send({ type: 'paused', lengthSeconds: 600 });
    const atPause = readEndText(actor);
    await vi.advanceTimersByTimeAsync(5 * MINUTE);

    expect(atPause).toBe('05:06');
    expect(readEndText(actor)).toBe('05:11');
    actor.stop();
  });

  it('resumes Dishes at 07:26 with 6 min left when a pause for 20 minutes at 07:06 replaces one for 10 minutes at 07:04', async () => {
    vi.setSystemTime(new Date('2026-12-16T07:00:00.000Z'));
    const { actor } = startStoppableRun([toTask('Dishes', 10 * 60)]);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);

    actor.send({ type: 'paused', lengthSeconds: 600 });
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    actor.send({ type: 'paused', lengthSeconds: 1200 });
    const pauseText = toPauseText(toRoutineRunState(actor.getSnapshot()), Date.now());
    await vi.advanceTimersByTimeAsync(20 * MINUTE - SECOND);
    const paused = toRoutineRunState(actor.getSnapshot());
    await vi.advanceTimersByTimeAsync(SECOND);
    const resumed = toRoutineRunState(actor.getSnapshot());

    expect(paused.phase).toBe('paused');
    expect(pauseText).toBe('Paused, resumes in 20:00');
    expect(new Date().toISOString()).toBe('2026-12-16T07:26:00.000Z');
    expect(resumed.phase).toBe('running');
    expect(resumed.currentEndsAt - Date.now()).toBe(6 * MINUTE);
    actor.stop();
  });

  it('counts down on past the set end when a 10-minute pause is resumed after 1 minute', async () => {
    const { actor } = startStoppableRun([toTask('Dishes', 30 * 60)]);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);

    actor.send({ type: 'paused', lengthSeconds: 600 });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'resumed' });
    await vi.advanceTimersByTimeAsync(12 * MINUTE);
    const state = toRoutineRunState(actor.getSnapshot());

    expect(state.phase).toBe('running');
    expect(state.currentEndsAt - Date.now()).toBe(14 * MINUTE);
    actor.stop();
  });

  it('starts Counters at once with its full time when Dishes is confirmed done during a 10-minute pause', async () => {
    const tasks = [toTask('Dishes', 10 * 60), toTask('Counters', 30 * 60)];
    const { actor, markStepDone } = startStoppableRun(tasks);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);

    actor.send({ type: 'paused', lengthSeconds: 600 });
    await vi.advanceTimersByTimeAsync(6 * MINUTE);
    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    const state = toRoutineRunState(actor.getSnapshot());

    expect(markStepDone.mock.calls[0]?.[0].timeSpentSeconds).toBe(4 * 60);
    expect(state.phase).toBe('running');
    expect(state.steps[state.currentIndex]?.taskTitle).toBe('Counters');
    expect(state.currentEndsAt - Date.now()).toBe(20 * MINUTE);
    actor.stop();
  });

  it('pauses Pack gym bag at +2:15 overtime for 1 minute, and shows +2:16 one second after it resumes', async () => {
    const { actor } = startStoppableRun([waitingForDone(toTask('Pack gym bag', 5 * 60))]);
    await vi.advanceTimersByTimeAsync(7 * MINUTE + 15 * SECOND);

    actor.send({ type: 'paused', lengthSeconds: 60 });
    await vi.advanceTimersByTimeAsync(MINUTE + SECOND);
    const state = toRoutineRunState(actor.getSnapshot());

    expect(state.phase).toBe('running');
    expect(state.isOvertime).toBe(true);
    expect(Date.now() - state.currentEndsAt).toBe(2 * MINUTE + 16 * SECOND);
    actor.stop();
  });

  it('counts the 5 min after the pause ran out when Done comes before a late timer fires', async () => {
    const { actor, markStepDone } = startStoppableRun([toTask('Dishes', 30 * 60)]);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);
    actor.send({ type: 'paused', lengthSeconds: 600 });
    vi.setSystemTime(new Date('2026-12-16T10:15:00.000Z'));

    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(markStepDone.mock.calls[0]?.[0].timeSpentSeconds).toBe(9 * 60);
    actor.stop();
  });

  it('ends Dishes at 10:16 when Pause comes at 10:20, before the late timer of a pause that ended at 10:10', async () => {
    const tasks = [toTask('Dishes', 10 * 60), toTask('Counters', 30 * 60)];
    const { actor, markStepDone } = startStoppableRun(tasks);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);
    actor.send({ type: 'paused', lengthSeconds: 600 });
    vi.setSystemTime(new Date('2026-12-16T10:20:00.000Z'));

    actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(0);
    const state = toRoutineRunState(actor.getSnapshot());

    expect(markStepDone.mock.calls[0]?.[0].timeSpentSeconds).toBe(10 * 60);
    expect(state.steps[state.currentIndex]?.taskTitle).toBe('Counters');
    expect(state.phase).toBe('running');
    expect(new Date(state.currentEndsAt).toISOString()).toBe('2026-12-16T10:46:00.000Z');
    actor.stop();
  });
});
