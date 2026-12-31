import { describe, expect, it } from 'vitest';

import { toOpenRunSteps } from '../../src/routine-run/run-plan-steps.helpers';
import { listNextStep } from '../../src/task/next-step.helpers';
import { toPushUpWorkout } from '../_fixtures/task/push-up-workout';

describe('the next step of a task with a group inside a group', () => {
  it.each([
    { progress: 'nothing', task: toPushUpWorkout(), title: 'Down' },
    {
      progress: 'Down of rep 1',
      task: toPushUpWorkout({ down: { inner: 1 } }),
      title: 'Up',
    },
    {
      progress: 'every rep of set 1',
      task: toPushUpWorkout({ down: { outer: 1, inner: 0 }, up: { outer: 1, inner: 0 } }),
      title: 'Rest',
    },
    {
      progress: 'set 1',
      task: toPushUpWorkout({
        down: { outer: 1, inner: 0 },
        up: { outer: 1, inner: 0 },
        rest: { inner: 1 },
      }),
      title: 'Down',
    },
  ])('is $title after $progress, and a run starts with it', ({ task, title }) => {
    const [first] = toOpenRunSteps({ task, entryKey: '0:push-up', routines: [] });

    expect(listNextStep(task.steps, task.groups).map(step => step.title)).toEqual([title]);
    expect(first?.stepTitle).toBe(title);
  });
});
