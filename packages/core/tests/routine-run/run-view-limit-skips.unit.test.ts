import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Task } from '../../src/task/task';
import { cleaningTagId, toView } from '../_fixtures/routine/routine-views';
import { toStepTask } from '../_fixtures/routine-run/background-run';
import {
  readCurrentStep,
  readPlan,
  startViewRun,
  taggedCleaning,
  toErrand,
} from '../_fixtures/routine-run/view-run';

const MINUTE = 60 * 1000;

const errand: Task = {
  ...toStepTask('Errand', [
    ['Step A', 4],
    ['Step B', 3],
    ['Step C', 5],
  ]),
  tagIds: [cleaningTagId],
};

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-14T12:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a skip in a view with a limit', () => {
  it.each([
    [1, ['Step A', 'Step B', 'Step C']],
    [3, ['Step A', 'Step B']],
  ])(
    'counts the %i min before you skip step A toward a limit of 10 minutes',
    async (minutes, plan) => {
      const view = toView('Errands view', {
        filter: taggedCleaning,
        limit: { unit: 'minutes', count: 10 },
      });
      const { actor } = await startViewRun([view], { tasks: [errand] });

      await vi.advanceTimersByTimeAsync(minutes * MINUTE);
      actor.send({ type: 'stepSkipped' });

      expect(readPlan(actor)).toEqual(plan);
      actor.stop();
    }
  );

  it('leaves a pause out of the time before you skip step A', async () => {
    const view = toView('Errands view', {
      filter: taggedCleaning,
      limit: { unit: 'minutes', count: 10 },
    });
    const { actor } = await startViewRun([view], { tasks: [errand] });

    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(20 * MINUTE);
    actor.send({ type: 'stepSkipped' });

    expect(readPlan(actor)).toEqual(['Step A', 'Step B', 'Step C']);
    actor.stop();
  });

  it('counts no minutes for the 3 loops of Push-ups when you skip the task right away', async () => {
    const pushUps = toErrand('Push-ups', 4);
    const looped = { ...pushUps, steps: pushUps.steps.map(step => ({ ...step, loopCount: 3 })) };
    const view = toView('Exercise view', {
      filter: taggedCleaning,
      limit: { unit: 'minutes', count: 10 },
    });
    const { actor } = await startViewRun([view], { tasks: [looped, toErrand('Stretch', 8)] });

    actor.send({ type: 'taskSkipped' });

    expect(readCurrentStep(actor)).toBe('Stretch');
    actor.stop();
  });

  it('counts a skipped step toward a limit of 2 steps', async () => {
    const view = toView('Errands view', {
      filter: taggedCleaning,
      limit: { unit: 'steps', count: 2 },
    });
    const { actor } = await startViewRun([view], { tasks: [errand] });

    actor.send({ type: 'stepSkipped' });

    expect(readPlan(actor)).toEqual(['Step A', 'Step B']);
    actor.stop();
  });
});
