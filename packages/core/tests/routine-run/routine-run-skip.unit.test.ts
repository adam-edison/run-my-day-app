import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState } from '../../src/routine-run/routine-run';
import type { Repeat, Task } from '../../src/task/task';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { startChangeableRun } from '../_fixtures/routine-run/changeable-run';
import { toPlayingTitles } from '../_fixtures/routine-run/routine-run';
import {
  readCurrentStep,
  toCleanKitchen,
  toPushUpWorkout,
} from '../_fixtures/routine-run/skip-tasks';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-14T12:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('what a skip leaves on the task', () => {
  it('keeps Clean kitchen open with only Floor left, plays only Floor in the next run, and completes it there', async () => {
    const run = startChangeableRun(toCleanKitchen());
    await run.finishSteps(2);
    run.actor.send({ type: 'stepSkipped' });
    await vi.advanceTimersByTimeAsync(0);
    const afterSkip = run.saved.task;
    const { phase } = toRoutineRunState(run.actor.getSnapshot());
    run.actor.stop();

    const nextRun = startChangeableRun(afterSkip);
    await vi.advanceTimersByTimeAsync(0);
    const { steps } = toRoutineRunState(nextRun.actor.getSnapshot());
    await nextRun.finishSteps(1);

    expect(phase).toBe('complete');
    expect(afterSkip).toMatchObject({ status: 'ready', completionCount: 0 });
    expect(afterSkip.steps.map(step => step.status)).toEqual(['done', 'done', 'ready']);
    expect(steps.map(step => step.stepTitle)).toEqual(['Floor']);
    expect(nextRun.saved.task).toMatchObject({ status: 'done', completionCount: 1 });
    nextRun.actor.stop();
  });

  it('keeps Clean kitchen open when you skip Dishes and do Counters and Floor', async () => {
    const run = startChangeableRun(toCleanKitchen());
    await vi.advanceTimersByTimeAsync(0);

    run.actor.send({ type: 'stepSkipped' });
    await run.finishSteps(2);

    expect(run.saved.task).toMatchObject({ status: 'ready', completionCount: 0 });
    expect(run.saved.task.steps.map(step => step.status)).toEqual(['ready', 'done', 'done']);
    run.actor.stop();
  });

  it('changes nothing on Clean kitchen when you skip the whole task', async () => {
    const kitchen = toCleanKitchen();
    const run = startChangeableRun(kitchen);
    await vi.advanceTimersByTimeAsync(0);

    run.actor.send({ type: 'taskSkipped' });
    await vi.advanceTimersByTimeAsync(0);

    expect(run.saved.task).toEqual(kitchen);
    expect(toRoutineRunState(run.actor.getSnapshot()).phase).toBe('complete');
    run.actor.stop();
  });

  it('leaves Fix sink without a due date when you skip it on Monday, and plays it again on Tuesday', async () => {
    const run = startChangeableRun(toTask('Fix sink', 600));
    await vi.advanceTimersByTimeAsync(0);

    run.actor.send({ type: 'stepSkipped' });
    await vi.advanceTimersByTimeAsync(0);

    expect(run.saved.task.due).toBeNull();
    expect(toPlayingTitles([run.saved.task], '2026-12-15T12:00:00.000Z')).toEqual(['Fix sink']);
    run.actor.stop();
  });

  it('keeps Water plants due Monday with 2 of 10 times done when you skip it, and plays it again on Tuesday', async () => {
    const repeat: Repeat = {
      type: 'dueDates',
      ifMissed: 'oweAll',
      rule: { frequency: 'weekly', interval: 1, days: ['monday', 'wednesday', 'friday'] },
      ends: { type: 'afterCount', count: 10, completedCount: 2 },
    };
    const due = { date: '2026-12-14', time: null, isOptional: false };
    const run = startChangeableRun({ ...toTask('Water plants', 300), due, repeat });
    await vi.advanceTimersByTimeAsync(0);

    run.actor.send({ type: 'stepSkipped' });
    await vi.advanceTimersByTimeAsync(0);

    expect(run.saved.task).toMatchObject({ due, repeat });
    expect(toPlayingTitles([run.saved.task], '2026-12-15T12:00:00.000Z')).toEqual(['Water plants']);
    run.actor.stop();
  });

  it('starts "Up" of rep 4 when you skip "Down" of rep 4, and leaves one loop of "Down" for the next run', async () => {
    const run = startChangeableRun(toPushUpWorkout());
    await run.finishSteps(6);
    const before = readCurrentStep(run.actor);

    run.actor.send({ type: 'stepSkipped' });
    const afterSkip = readCurrentStep(run.actor);
    await run.finishSteps(12);
    const lastUp = readCurrentStep(run.actor);
    await run.finishSteps(1);
    const afterLastUp = readCurrentStep(run.actor);
    await run.finishSteps(1);

    expect([before, afterSkip, lastUp, afterLastUp]).toEqual([
      ['Down', 4],
      ['Up', 4],
      ['Up', 10],
      ['Rest', null],
    ]);
    expect(
      run.saved.task.steps.map(step => [step.title, step.status, step.finishedRounds])
    ).toEqual([
      ['Down', 'ready', 9],
      ['Up', 'done', 10],
      ['Rest', 'done', 1],
    ]);
    expect(run.saved.task.status).toBe('ready');
    run.actor.stop();
  });

  it('completes a task that plays twice when you skip its first play and do its second', async () => {
    const task: Task = {
      ...toTask('Water plants', 300),
      due: { date: '2026-12-13', time: null, isOptional: false },
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
    };
    const run = startChangeableRun(task, 2);
    await vi.advanceTimersByTimeAsync(0);

    run.actor.send({ type: 'stepSkipped' });
    await run.finishSteps(1);

    expect(run.saved.task).toMatchObject({ completionCount: 1, due: { date: '2026-12-14' } });
    run.actor.stop();
  });
});
