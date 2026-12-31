import { describe, expect, it } from 'vitest';

import {
  applyStepProgress,
  completeAllSteps,
  toTaskProgress,
} from '../../src/task/task-progress.helpers';
import { toPushUpWorkout } from '../_fixtures/task/push-up-workout';

describe('completing a task with a group inside a group', () => {
  it('finishes every loop left of both groups', () => {
    const task = toPushUpWorkout({
      down: { outer: 1, inner: 3 },
      up: { outer: 1, inner: 3 },
      rest: { inner: 1 },
    });

    const completed = completeAllSteps(task.steps, task.groups);

    expect(completed.map(step => [step.title, step.status, step.timeSpentSeconds])).toEqual([
      ['Down', 'done', 34],
      ['Up', 'done', 34],
      ['Rest', 'done', 120],
    ]);
  });

  it('brings back set 1, rep 4 when an undo reaches the server as JSON', () => {
    const task = toPushUpWorkout({ down: { inner: 3 }, up: { inner: 3 } });
    const before = JSON.parse(JSON.stringify(toTaskProgress(task)));

    const completed = completeAllSteps(task.steps, task.groups);
    const undone = applyStepProgress(completed, before.steps);

    expect(completed[0]?.finishedOuterRounds).toBe(2);
    expect(undone).toEqual(task.steps);
  });
});
