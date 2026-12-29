import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type RoutineRunApis, toRoutineRunState } from '../../src/routine-run/routine-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import {
  startMissingRun,
  startRun,
  toMarkedDone,
  toHeldAnswer,
  toRunLogApi,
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
    const vitamins = { ...toTask('Vitamins', 60), status: 'canceled' as const };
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

  it('sends the run start once the routine loads, and the end with each step run once the last step ends', async () => {
    const makeBed = toTask('Make bed', 60);
    const shower = toTask('Shower', 60);
    const runLogApi = toRunLogApi();
    const actor = startRun([makeBed, shower], toMarkedDone(makeBed), runLogApi);
    await vi.advanceTimersByTimeAsync(0);
    const startCalls = runLogApi.recordRunStart.mock.calls.map(([record]) => record);

    await vi.advanceTimersByTimeAsync(20 * SECOND);
    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    const endCalls = runLogApi.recordRunEnd.mock.calls.map(([record]) => record);

    expect(startCalls).toEqual([
      {
        runId: '7b0f5d36-3c1f-4a2e-9d8b-5f6e1c2a3b4d',
        routineId: expect.any(String),
        routineName: 'Morning routine',
        startedAt: '2026-12-16T12:00:00.000Z',
      },
    ]);
    expect(endCalls).toEqual([
      {
        runId: '7b0f5d36-3c1f-4a2e-9d8b-5f6e1c2a3b4d',
        routineId: startCalls[0]?.routineId,
        routineName: 'Morning routine',
        endedAt: '2026-12-16T12:01:20.000Z',
        outcome: 'complete',
        stepRuns: [
          {
            taskId: makeBed.id,
            stepId: makeBed.steps[0]?.id,
            startedAt: '2026-12-16T12:00:00.000Z',
            estimateSeconds: 60,
            realSeconds: 20,
            outcome: 'done',
          },
          {
            taskId: shower.id,
            stepId: shower.steps[0]?.id,
            startedAt: '2026-12-16T12:00:20.000Z',
            estimateSeconds: 60,
            realSeconds: 60,
            outcome: 'done',
          },
        ],
        pauseChanges: [],
        extensions: [],
      },
    ]);
    actor.stop();
  });

  it('finishes the run and sends its end when the run start cannot be recorded', async () => {
    const makeBed = toTask('Make bed', 60);
    const runLogApi = toRunLogApi();
    runLogApi.recordRunStart.mockRejectedValue(new Error('offline'));
    const actor = startRun([makeBed], toMarkedDone(makeBed), runLogApi);
    await vi.advanceTimersByTimeAsync(0);

    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(toRoutineRunState(actor.getSnapshot()).phase).toBe('complete');
    expect(runLogApi.recordRunEnd).toHaveBeenCalledTimes(1);
    actor.stop();
  });

  it('sends the run end of a routine with nothing to play only after the run start answers', async () => {
    const vitamins = { ...toTask('Vitamins', 60), status: 'canceled' as const };
    const runLogApi = toRunLogApi();
    const startAnswer = toHeldAnswer();
    runLogApi.recordRunStart.mockReturnValue(startAnswer.promise);
    const actor = startRun([vitamins], toMarkedDone(vitamins), runLogApi);
    await vi.advanceTimersByTimeAsync(0);
    const endCallsBeforeAnswer = runLogApi.recordRunEnd.mock.calls.length;

    startAnswer.answer();
    await vi.advanceTimersByTimeAsync(0);

    expect(endCallsBeforeAnswer).toBe(0);
    expect(runLogApi.recordRunEnd).toHaveBeenCalledTimes(1);
    actor.stop();
  });
});
