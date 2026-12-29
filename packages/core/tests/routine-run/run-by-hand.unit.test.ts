import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState } from '../../src/routine-run/routine-run';
import { openRunsByHand, toStepSource, toTaskOf } from '../_fixtures/routine-run/run-by-hand';

const MINUTE = 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-28T19:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the run of a step that you start by hand', () => {
  it('records 35 min for Buy stamps, started at 14:00 and confirmed done at 14:35', async () => {
    const task = toTaskOf('Errands', [
      { title: 'Buy stamps', estimateSeconds: 20 * 60, waitForDone: true },
    ]);
    const { actor, start, readTask, readStepRuns } = openRunsByHand(task);

    start(toStepSource(task, 'Buy stamps'));
    await vi.advanceTimersByTimeAsync(35 * MINUTE);
    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(readStepRuns()).toEqual([{ realSeconds: 35 * 60, outcome: 'done' }]);
    expect(readTask().steps[0]).toMatchObject({ status: 'done', timeSpentSeconds: 35 * 60 });
    actor.stop();
  });

  it('records 35 min for Buy stamps, paused from 14:10 to 14:16 and confirmed done at 14:41', async () => {
    const task = toTaskOf('Errands', [
      { title: 'Buy stamps', estimateSeconds: 20 * 60, waitForDone: true },
    ]);
    const { actor, start, readTask, readStepRuns } = openRunsByHand(task);

    start(toStepSource(task, 'Buy stamps'));
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(6 * MINUTE);
    actor.send({ type: 'resumed' });
    await vi.advanceTimersByTimeAsync(25 * MINUTE);
    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(readStepRuns()).toEqual([{ realSeconds: 35 * 60, outcome: 'done' }]);
    expect(readTask().steps[0]).toMatchObject({ status: 'done', timeSpentSeconds: 35 * 60 });
    actor.stop();
  });

  it('ends Buy stamps by itself at 14:20 with 20 min when Wait for done is off', async () => {
    const task = toTaskOf('Errands', [
      { title: 'Buy stamps', estimateSeconds: 20 * 60, waitForDone: false },
    ]);
    const { actor, start, readStepRuns } = openRunsByHand(task);

    start(toStepSource(task, 'Buy stamps'));
    await vi.advanceTimersByTimeAsync(19 * MINUTE);
    const before = toRoutineRunState(actor.getSnapshot()).phase;
    await vi.advanceTimersByTimeAsync(MINUTE);

    expect(before).toBe('running');
    expect(toRoutineRunState(actor.getSnapshot()).phase).toBe('complete');
    expect(readStepRuns()).toEqual([{ realSeconds: 20 * 60, outcome: 'done' }]);
    actor.stop();
  });

  it('records a stopped step as interrupted, and the next run starts it with its full 20 min', async () => {
    const task = toTaskOf('Errands', [{ title: 'Buy stamps', estimateSeconds: 20 * 60 }]);
    const { actor, start, readTask, readStepRuns } = openRunsByHand(task);

    start(toStepSource(task, 'Buy stamps'));
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    actor.send({ type: 'stopConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    const stoppedTask = readTask();
    start(toStepSource(task, 'Buy stamps'));
    await vi.advanceTimersByTimeAsync(0);
    const { currentEndsAt } = toRoutineRunState(actor.getSnapshot());

    expect(readStepRuns()).toEqual([{ realSeconds: 5 * 60, outcome: 'interrupted' }]);
    expect(stoppedTask.steps[0]).toMatchObject({ status: 'ready', timeSpentSeconds: null });
    expect(currentEndsAt - Date.now()).toBe(20 * MINUTE);
    actor.stop();
  });

  it('ends the run when you skip its only step, and the step stays Ready', async () => {
    const task = toTaskOf('Errands', [{ title: 'Buy stamps', estimateSeconds: 20 * 60 }]);
    const { actor, start, readTask } = openRunsByHand(task);

    start(toStepSource(task, 'Buy stamps'));
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    actor.send({ type: 'stepSkipped' });
    await vi.advanceTimersByTimeAsync(0);

    expect(toRoutineRunState(actor.getSnapshot()).phase).toBe('complete');
    expect(readTask().steps[0]?.status).toBe('ready');
    actor.stop();
  });

  it('gives Buy stamps 5 more minutes in the run, and keeps its estimate of 20 min', async () => {
    const task = toTaskOf('Errands', [{ title: 'Buy stamps', estimateSeconds: 20 * 60 }]);
    const { actor, start, readTask } = openRunsByHand(task);

    start(toStepSource(task, 'Buy stamps'));
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    actor.send({ type: 'extended', addedSeconds: 5 * 60 });
    const { currentEndsAt } = toRoutineRunState(actor.getSnapshot());

    expect(currentEndsAt - Date.now()).toBe(20 * MINUTE);
    expect(readTask().steps[0]?.estimateSeconds).toBe(20 * 60);
    actor.stop();
  });

  it('finds no run for a step that is no longer in its task', async () => {
    const task = toTaskOf('Errands', [{ title: 'Buy stamps', estimateSeconds: 20 * 60 }]);
    const { actor, start } = openRunsByHand(task);

    start({ type: 'step', id: '3e9b7d52-1c4f-4a86-b0d3-6f8e2a5c7b19', taskId: task.id });
    await vi.advanceTimersByTimeAsync(0);

    expect(toRoutineRunState(actor.getSnapshot()).phase).toBe('notFound');
    actor.stop();
  });
});
