import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState } from '../../src/routine-run/routine-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import {
  startStoppableRun,
  toInterruptedTask,
  waitingForDone,
} from '../_fixtures/routine-run/routine-run';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('stopping a run', () => {
  it('stops Morning routine in Pack gym bag at 3 of 5 min: Shower done, Pack gym bag interrupted, Vitamins not reached, run incomplete', async () => {
    const shower = toTask('Shower', 10 * 60);
    const packGymBag = toTask('Pack gym bag', 5 * 60);
    const vitamins = toTask('Vitamins', 2 * 60);
    const run = startStoppableRun([shower, packGymBag, vitamins]);
    await vi.advanceTimersByTimeAsync(13 * MINUTE);

    run.actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    run.actor.send({ type: 'stopConfirmed' });
    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    expect(toRoutineRunState(run.actor.getSnapshot()).phase).toBe('stopped');
    expect(run.markStepDone.mock.calls.map(([request]) => request)).toEqual([
      { id: shower.id, stepId: shower.steps[0]?.id, timeSpentSeconds: 600 },
    ]);
    expect(run.interruptStep.mock.calls.map(([request]) => request)).toEqual([
      { id: packGymBag.id, stepId: packGymBag.steps[0]?.id, timeSpentSeconds: 180 },
    ]);
    expect(run.runLogApi.recordRunEnd.mock.calls.map(([record]) => record)).toEqual([
      {
        runId: '7b0f5d36-3c1f-4a2e-9d8b-5f6e1c2a3b4d',
        routineId: expect.any(String),
        routineName: 'Morning routine',
        endedAt: '2026-12-16T12:14:00.000Z',
        outcome: 'incomplete',
        stepRuns: [
          {
            taskId: shower.id,
            stepId: shower.steps[0]?.id,
            startedAt: '2026-12-16T12:00:00.000Z',
            estimateSeconds: 600,
            realSeconds: 600,
            outcome: 'done',
          },
          {
            taskId: packGymBag.id,
            stepId: packGymBag.steps[0]?.id,
            startedAt: '2026-12-16T12:10:00.000Z',
            estimateSeconds: 300,
            realSeconds: 180,
            outcome: 'interrupted',
          },
        ],
      },
    ]);
    run.actor.stop();
  });

  it('notes the step on the stopped run when its interruption cannot be saved', async () => {
    const { actor, interruptStep } = startStoppableRun([toTask('Shower', 10 * 60)]);
    interruptStep.mockRejectedValue(new Error('offline'));
    await vi.advanceTimersByTimeAsync(MINUTE);

    actor.send({ type: 'paused' });
    actor.send({ type: 'stopConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    const state = toRoutineRunState(actor.getSnapshot());

    expect(state.phase).toBe('stopped');
    expect(state.notes).toEqual([{ stepTitle: 'Do it', reason: 'unconfirmed' }]);
    actor.stop();
  });
});

describe('resuming an interrupted step', () => {
  it('resumes Draft, 30 min, at 12 min elapsed with 18 min left, and records 31 min when done 1 min over', async () => {
    const draft = waitingForDone(toInterruptedTask(toTask('Write report', 30 * 60), 12 * 60));
    const { actor, markStepDone } = startStoppableRun([draft]);
    await vi.advanceTimersByTimeAsync(0);
    const resumed = toRoutineRunState(actor.getSnapshot());
    const leftAtResume = resumed.currentEndsAt - Date.now();

    await vi.advanceTimersByTimeAsync(19 * MINUTE);
    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(leftAtResume).toBe(18 * MINUTE);
    expect(markStepDone.mock.calls[0]?.[0].timeSpentSeconds).toBe(31 * 60);
    actor.stop();
  });

  it('logs a 60 s Stretch stopped at 15 s and at 30 s as three stretches: 15 s, 15 s, and 30 s done', async () => {
    const stretch = toTask('Stretch', 60);
    const first = startStoppableRun([stretch]);
    await vi.advanceTimersByTimeAsync(15 * SECOND);
    first.actor.send({ type: 'paused' });
    first.actor.send({ type: 'stopConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    const second = startStoppableRun([toInterruptedTask(stretch, 15)]);
    await vi.advanceTimersByTimeAsync(15 * SECOND);
    second.actor.send({ type: 'paused' });
    second.actor.send({ type: 'stopConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    const third = startStoppableRun([toInterruptedTask(stretch, 30)]);
    await vi.advanceTimersByTimeAsync(30 * SECOND);

    const stretches = [first, second, third].flatMap(run =>
      run.runLogApi.recordRunEnd.mock.calls.flatMap(([record]) => record.stepRuns)
    );

    expect(
      stretches.map(({ estimateSeconds, realSeconds, outcome }) => [
        estimateSeconds,
        realSeconds,
        outcome,
      ])
    ).toEqual([
      [60, 15, 'interrupted'],
      [60, 15, 'interrupted'],
      [60, 30, 'done'],
    ]);
    expect(second.interruptStep.mock.calls[0]?.[0].timeSpentSeconds).toBe(30);
    expect(third.markStepDone.mock.calls[0]?.[0].timeSpentSeconds).toBe(60);
    expect(toRoutineRunState(third.actor.getSnapshot()).phase).toBe('complete');
  });

  it('ends Counters at once and starts Floor when its new estimate, 30 s, is under its 1 min elapsed', async () => {
    const counters = toInterruptedTask(toTask('Counters', 30), 60);
    const { actor } = startStoppableRun([counters, toTask('Floor', 10 * 60)]);

    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(0);
    const state = toRoutineRunState(actor.getSnapshot());

    expect(state.steps[state.currentIndex]?.taskTitle).toBe('Floor');
    expect(state.currentEndsAt - Date.now()).toBe(10 * MINUTE);
    actor.stop();
  });

  it('starts Counters in overtime at +0:30 when it waits for done with 30 s estimated and 1 min elapsed', async () => {
    const counters = waitingForDone(toInterruptedTask(toTask('Counters', 30), 60));
    const { actor } = startStoppableRun([counters]);

    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(0);
    const state = toRoutineRunState(actor.getSnapshot());

    expect(state.isOvertime).toBe(true);
    expect(Date.now() - state.currentEndsAt).toBe(30 * SECOND);
    actor.stop();
  });
});
