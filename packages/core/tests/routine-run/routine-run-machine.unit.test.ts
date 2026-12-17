import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type RoutineRunApis, toRoutineRunState } from '../../src/routine-run/routine-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import {
  startMissingRun,
  startRun,
  toMarkedDone,
  toSentTimes,
} from '../_fixtures/routine-run/routine-run';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a routine run', () => {
  it('ends Dishes early at 6 of 10 min with Done, records 6 min, and starts the next step now', async () => {
    const dishes = toTask('Dishes', 10 * 60);
    const counters = toTask('Counters', 5 * 60);
    const markStepDone = toMarkedDone(dishes);
    const actor = startRun([dishes, counters], markStepDone);
    await vi.advanceTimersByTimeAsync(0);

    await vi.advanceTimersByTimeAsync(6 * MINUTE);
    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    const state = toRoutineRunState(actor.getSnapshot());

    expect(toSentTimes(markStepDone)).toEqual([6 * 60]);
    expect(state.steps[state.currentIndex]?.taskTitle).toBe('Counters');
    expect(state.currentEndsAt - Date.now()).toBe(5 * MINUTE);
    actor.stop();
  });

  it('ends a step when its time runs out, records its estimate, and starts the next step at that moment', async () => {
    const makeBed = toTask('Make bed', 60);
    const shower = toTask('Shower', 5 * 60);
    const markStepDone = toMarkedDone(makeBed);
    const actor = startRun([makeBed, shower], markStepDone);
    await vi.advanceTimersByTimeAsync(0);

    await vi.advanceTimersByTimeAsync(MINUTE);
    const state = toRoutineRunState(actor.getSnapshot());

    expect(toSentTimes(markStepDone)).toEqual([60]);
    expect(state.steps[state.currentIndex]?.taskTitle).toBe('Shower');
    expect(state.currentEndsAt - Date.now()).toBe(5 * MINUTE);
    actor.stop();
  });

  it('completes the run when the last step is confirmed done, and records at least 1 second', async () => {
    const makeBed = toTask('Make bed', 60);
    const shower = toTask('Shower', 60);
    const markStepDone = toMarkedDone(makeBed);
    const actor = startRun([makeBed, shower], markStepDone);
    await vi.advanceTimersByTimeAsync(0);

    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(10 * SECOND);
    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(toRoutineRunState(actor.getSnapshot()).phase).toBe('complete');
    expect(toSentTimes(markStepDone)).toEqual([1, 10]);
    actor.stop();
  });

  it('completes at once when no entry plays', async () => {
    const vitamins = { ...toTask('Vitamins', 60), status: 'backlog' as const };
    const markStepDone = toMarkedDone(vitamins);
    const actor = startRun([vitamins], markStepDone);
    await vi.advanceTimersByTimeAsync(0);

    expect(toRoutineRunState(actor.getSnapshot()).phase).toBe('complete');
    expect(markStepDone).not.toHaveBeenCalled();
    actor.stop();
  });

  it('keeps running and notes a step whose task was deleted, and an unanswered save that it does not send again', async () => {
    const makeBed = toTask('Make bed', 60);
    const shower = toTask('Shower', 60);
    const stretch = toTask('Stretch', 60);
    const markStepDone = vi
      .fn<RoutineRunApis['taskApi']['markStepDone']>()
      .mockResolvedValueOnce({ type: 'rejected', rejection: 'notFound' })
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue({ type: 'markedDone', task: stretch });
    const actor = startRun([makeBed, shower, stretch], markStepDone);
    await vi.advanceTimersByTimeAsync(0);

    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(10 * SECOND);
    const state = toRoutineRunState(actor.getSnapshot());

    expect(state.notes).toEqual([
      { stepTitle: 'Do it', reason: 'deleted' },
      { stepTitle: 'Do it', reason: 'unconfirmed' },
    ]);
    expect(state.steps[state.currentIndex]?.taskTitle).toBe('Stretch');
    expect(markStepDone).toHaveBeenCalledTimes(2);
    actor.stop();
  });

  it('notes a step done that the server refuses after the device saved it, and keeps running', async () => {
    const makeBed = toTask('Make bed', 60);
    const shower = toTask('Shower', 60);
    const markStepDone = vi
      .fn<RoutineRunApis['taskApi']['markStepDone']>()
      .mockResolvedValue({ type: 'markedDone', task: makeBed });
    const actor = startRun([makeBed, shower], markStepDone);
    await vi.advanceTimersByTimeAsync(0);
    const [firstStep] = toRoutineRunState(actor.getSnapshot()).steps;
    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    actor.send({ type: 'stepRefused', stepId: firstStep?.stepId ?? '', rejection: 'taskLocked' });
    const state = toRoutineRunState(actor.getSnapshot());

    expect(state.notes).toEqual([{ stepTitle: 'Do it', reason: 'taskEnded' }]);
    expect(state.steps[state.currentIndex]?.taskTitle).toBe('Shower');
    actor.stop();
  });

  it('shows the not found phase when the routine does not exist', async () => {
    const actor = startMissingRun();
    await vi.advanceTimersByTimeAsync(0);

    expect(toRoutineRunState(actor.getSnapshot()).phase).toBe('notFound');
    actor.stop();
  });
});
