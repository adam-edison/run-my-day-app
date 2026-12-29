import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  openRunAt,
  playUntil,
  readBackground,
  readCurrent,
  startByHand,
  startRoutine,
  toStepTask,
  toWashingTask,
} from '../_fixtures/routine-run/background-run';
import { toRunStore } from '../_fixtures/routine-run/routine-run';
import { toStepSource } from '../_fixtures/routine-run/run-by-hand';
import { readRunList } from '../_fixtures/routine-run/run-list';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a background step that you start by hand', () => {
  it('waits for Wash from 10:00 to 10:45, records 45 min, and does not play Load dryer', async () => {
    const laundry = toWashingTask();
    const { actor, runLogApi, markStepDone } = await openRunAt('10:00', { Housework: [laundry] });

    await startByHand(actor, toStepSource(laundry, 'Wash'));
    const started = [readCurrent(actor), ...readBackground(actor)];
    await playUntil('10:45');

    expect(started).toEqual(['Wash: nothing, waiting', 'Wash, 45 min']);
    expect(readCurrent(actor)).toBe('Wash: nothing, complete');
    expect(readBackground(actor)).toEqual([]);
    expect(markStepDone.mock.calls.map(([request]) => request)).toMatchObject([
      { timeSpentSeconds: 45 * 60, run: { isLastOfStep: true, isLastOfTask: false } },
    ]);
    expect(runLogApi.recordRunEnd.mock.calls.map(([record]) => record)).toMatchObject([
      {
        taskId: laundry.id,
        outcome: 'complete',
        stepRuns: [{ realSeconds: 45 * 60, outcome: 'done' }],
      },
    ]);
    actor.stop();
  });

  it('counts one round of Soak in a group of 3 loops, and leaves the other rounds for later', async () => {
    const task = toStepTask('Beans', [['Soak', 10, 'background']]);
    const group = { id: 'rounds', name: 'Rounds', loopCount: 3, position: 0 };
    const steps = task.steps.map(step => ({ ...step, groupId: 'rounds' }));
    const beans = { ...task, steps, groups: [group] };
    const { actor, markStepDone } = await openRunAt('10:00', { Dinner: [beans] });

    await startByHand(actor, toStepSource(beans, 'Soak'));
    await playUntil('10:10');

    expect(readCurrent(actor)).toBe('Soak: nothing, complete');
    expect(markStepDone.mock.calls.map(([request]) => request)).toMatchObject([
      { timeSpentSeconds: 10 * 60, run: { isLastOfStep: false, isLastOfTask: false } },
    ]);
    actor.stop();
  });

  it('waits for Wash in the run of the task Laundry, and then plays Load dryer', async () => {
    const laundry = toWashingTask();
    const { actor, markStepDone } = await openRunAt('10:00', { Housework: [laundry] });

    await startByHand(actor, { type: 'task', id: laundry.id });
    const first = readCurrent(actor);
    await playUntil('10:05');
    const second = readCurrent(actor);
    await playUntil('10:50');
    const third = readCurrent(actor);
    await playUntil('10:55');

    expect([first, second, third]).toEqual([
      'Laundry: Load washer, running',
      'Laundry: nothing, waiting',
      'Laundry: Load dryer, running',
    ]);
    expect(readCurrent(actor)).toBe('Laundry: nothing, complete');
    expect(markStepDone.mock.calls.map(([request]) => request.run?.isLastOfTask)).toEqual([
      false,
      false,
      true,
    ]);
    actor.stop();
  });
});

describe('a run by hand beside a task in the background', () => {
  it('plays Load dryer of Housework after Buy stamps, and Load dryer completes Laundry', async () => {
    const stamps = toStepTask('Errands', [['Buy stamps', 50]]);
    const laundry = toStepTask('Laundry', [
      ['Wash', 45, 'background'],
      ['Load dryer', 5],
    ]);
    const { actor, markStepDone } = await openRunAt('10:00', {
      Housework: [laundry],
      Errands: [stamps],
    });
    await startRoutine(actor, 'Housework');

    await startByHand(actor, toStepSource(stamps, 'Buy stamps'));
    await playUntil('10:49');
    const before = readCurrent(actor);
    await playUntil('10:50');
    const after = readCurrent(actor);
    await playUntil('10:55');

    expect(before).toBe('Buy stamps: Buy stamps, running');
    expect(after).toBe('Buy stamps: Load dryer, running');
    const saves = markStepDone.mock.calls.map(([{ id, run }]) => [id, run?.isLastOfTask]);
    expect(saves).toEqual([
      [laundry.id, false],
      [stamps.id, false],
      [laundry.id, true],
    ]);
    actor.stop();
  });

  it('leaves Laundry in the background when you start its step Load dryer or the whole task', async () => {
    const laundry = toWashingTask();
    const vacuum = toStepTask('Vacuum', [['Vacuum', 60]]);
    const { actor } = await openRunAt('10:00', { Housework: [laundry, vacuum] });
    await startRoutine(actor, 'Housework');
    await playUntil('10:10');

    await startByHand(actor, toStepSource(laundry, 'Load dryer'));
    const afterStep = readRunList(actor);
    await startByHand(actor, { type: 'task', id: laundry.id });
    const afterTask = readRunList(actor);

    expect(afterStep).toMatchObject({
      shown: 'Housework',
      message: { type: 'nothingPlays', sourceType: 'step', name: 'Load dryer' },
    });
    expect(afterTask).toMatchObject({
      shown: 'Housework',
      message: { type: 'nothingPlays', sourceType: 'task', name: 'Laundry' },
    });
    expect(readBackground(actor)).toEqual(['Wash, 40 min']);
    actor.stop();
  });

  it('plays Load dryer when the app opens at the page of a task run after Wash has ended', async () => {
    const laundry = toWashingTask();
    const runStore = toRunStore();
    const closed = await openRunAt('10:00', { Housework: [laundry] }, runStore);
    await startByHand(closed.actor, { type: 'task', id: laundry.id });
    await playUntil('10:10');
    closed.actor.send({ type: 'stopConfirmed' });
    await playUntil('10:11');
    closed.actor.send({ type: 'closed' });
    closed.actor.stop();

    vi.setSystemTime(new Date('2026-12-16T11:00:00.000Z'));
    const { actor } = await openRunAt('11:00', { Housework: [laundry] }, runStore);
    actor.send({
      type: 'runOpened',
      source: { type: 'task', id: laundry.id },
      runId: crypto.randomUUID(),
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(readCurrent(actor)).toBe('Laundry: Load dryer, running');
    actor.stop();
  });
});
