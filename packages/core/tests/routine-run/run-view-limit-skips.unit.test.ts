import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Task } from '../../src/task/task';
import { cleaningTagId } from '../_fixtures/routine/routine-views';
import { toStepTask } from '../_fixtures/routine-run/background-run';
import {
  readCurrentStep,
  startViewRun,
  toLimitedView,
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
    [1, [600, 540, 360]],
    [3, [600, 420, 240]],
  ])(
    'counts the %i min before you skip step A toward a limit of 10 minutes',
    async (minutes, secondsLeft) => {
      const view = toLimitedView('Errands view', { unit: 'minutes', count: 10 });
      const day = await startViewRun([view], { tasks: [errand] });

      await vi.advanceTimersByTimeAsync(minutes * MINUTE);
      await day.send({ type: 'stepSkipped' });

      expect(day.state.steps.map(step => step.viewSecondsLeft)).toEqual(secondsLeft);
      day.close();
    }
  );

  it('leaves a pause out of the time before you skip step A', async () => {
    const view = toLimitedView('Errands view', { unit: 'minutes', count: 10 });
    const day = await startViewRun([view], { tasks: [errand] });

    await vi.advanceTimersByTimeAsync(MINUTE);
    await day.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(20 * MINUTE);
    await day.send({ type: 'stepSkipped' });

    expect(day.state.steps.map(step => step.viewSecondsLeft)).toEqual([600, 540, 360]);
    day.close();
  });

  it('counts at most a second for the 3 loops of Push-ups when you skip the task right away', async () => {
    const pushUps = toErrand('Push-ups', 4);
    const looped = { ...pushUps, steps: pushUps.steps.map(step => ({ ...step, loopCount: 3 })) };
    const view = toLimitedView('Exercise view', { unit: 'minutes', count: 10 });
    const day = await startViewRun([view], { tasks: [looped, toErrand('Stretch', 8)] });

    await day.send({ type: 'taskSkipped' });

    expect(readCurrentStep(day)).toBe('Stretch');
    expect(day.state.steps.at(-1)?.viewSecondsLeft).toBeGreaterThanOrEqual(599);
    day.close();
  });
});
