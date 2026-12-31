import { describe, expect, it } from 'vitest';

import {
  applyStepProgress,
  completeAllSteps,
  keepStepProgress,
  markStepDone,
  toFreshSteps,
  toTaskProgress,
} from '../../src/task/task-progress.helpers';
import { toFinishedLoopTotal, toLoopsLeft } from '../../src/task/step-loops.helpers';
import { toStatusAfterSteps } from '../../src/task/task';

const pushUps = {
  id: 'push-ups',
  title: '10 push-ups',
  estimateSeconds: 120,
  loopCount: 3,
  waitForDone: false,
  groupId: null,
  status: 'ready' as const,
  timeSpentSeconds: null,
  finishedRounds: 0,
  finishedLoops: 0,
};
const work = { ...pushUps, id: 'work', title: 'Work', estimateSeconds: 20, loopCount: 1 };
const rest = { ...work, id: 'rest', title: 'Rest', estimateSeconds: 10, groupId: 'round' };

describe('loops of a step checked off by hand', () => {
  it('stays Ready through 2 of 3 loops of "10 push-ups", then is Done with 7 min', () => {
    const first = markStepDone([pushUps], [], { stepId: 'push-ups', timeSpentSeconds: 180 });
    const second = markStepDone(first, [], { stepId: 'push-ups', timeSpentSeconds: 120 });
    const third = markStepDone(second, [], { stepId: 'push-ups', timeSpentSeconds: 120 });

    const seen = [first, second, third].map(([step]) => [step?.status, step?.timeSpentSeconds]);
    expect(seen).toEqual([
      ['ready', 180],
      ['ready', 300],
      ['done', 420],
    ]);
    expect(first.map(step => toFinishedLoopTotal(step, { roundCount: 1 }))).toEqual([1]);
    expect(second.map(step => toFinishedLoopTotal(step, { roundCount: 1 }))).toEqual([2]);
  });

  it('counts one check of "Work" in "Round" x 8 as 1 of 8 loops', () => {
    const round = { id: 'round', name: 'Round', loopCount: 8, position: 0 };
    const steps = [{ ...work, groupId: 'round' }];

    const checked = markStepDone(steps, [round], { stepId: 'work', timeSpentSeconds: 20 });

    expect(
      checked.map(step => [step.status, toFinishedLoopTotal(step, { roundCount: 8 })])
    ).toEqual([['ready', 1]]);
  });

  it('keeps no time when every loop is checked off with no time', () => {
    const steps = [{ ...pushUps, loopCount: 2 }];
    const first = markStepDone(steps, [], { stepId: 'push-ups', timeSpentSeconds: null });
    const second = markStepDone(first, [], { stepId: 'push-ups', timeSpentSeconds: null });

    expect(second.map(step => [step.status, step.timeSpentSeconds])).toEqual([['done', null]]);
  });
});

describe('completing a task whose steps have loops left', () => {
  it('finishes loops 2 and 3 of "10 push-ups" with 2 min each, and undo brings back 1 of 3 with 3 min', () => {
    const started = markStepDone([pushUps], [], { stepId: 'push-ups', timeSpentSeconds: 180 });
    const saved = { status: 'ready' as const, steps: started, due: null, repeat: null };
    const before = toTaskProgress({ ...saved, lastCompletedAt: null });

    const completed = completeAllSteps(started, []);
    const undone = applyStepProgress(completed, before.steps);

    expect(completed.map(step => [step.status, step.timeSpentSeconds])).toEqual([['done', 420]]);
    expect(undone).toEqual(started);
  });

  it('finishes every round left of a group in round 3 of 8', () => {
    const round = { id: 'round', name: 'Round', loopCount: 8, position: 0 };
    const steps = [{ ...work, groupId: 'round', finishedRounds: 2, timeSpentSeconds: 50 }];

    const completed = completeAllSteps(steps, [round]);

    expect(completed.map(step => [step.status, step.timeSpentSeconds])).toEqual([['done', 170]]);
  });

  it('clears the finished loops when the steps start again', () => {
    const steps = [{ ...pushUps, finishedLoops: 2, timeSpentSeconds: 300 }];

    expect(toFreshSteps(steps)).toEqual([pushUps]);
  });
});

describe('changing the loops of a started group', () => {
  it('leaves 3, 1, and 0 loops of "Rest", stopped in round 3, when "Round" changes to 5, 3, and 2', () => {
    const stopped = { ...rest, finishedRounds: 2 };

    expect([5, 3, 2].map(roundCount => toLoopsLeft(stopped, { roundCount }))).toEqual([3, 1, 0]);
  });

  it('keeps the task open when no loops are left', () => {
    const stopped = { ...rest, finishedRounds: 2 };
    const saved = { status: 'ready' as const, steps: [stopped] };

    const steps = keepStepProgress(saved, [rest], { status: 'ready' });

    expect(steps).toEqual([stopped]);
    expect(toStatusAfterSteps(steps, 'ready')).toBe('ready');
  });

  it('brings every finished loop back when a lowered loop count is raised again', () => {
    const stopped = { ...pushUps, finishedLoops: 2 };

    expect(toLoopsLeft({ ...stopped, loopCount: 1 }, { roundCount: 1 })).toBe(0);
    expect(toLoopsLeft({ ...stopped, loopCount: 5 }, { roundCount: 1 })).toBe(3);
  });
});

describe('saving a step that joins, leaves, or comes back', () => {
  it('drops the finished rounds of a step that left its group', () => {
    const saved = {
      status: 'ready' as const,
      steps: [{ ...work, groupId: 'round', finishedRounds: 2, timeSpentSeconds: 40 }],
    };

    expect(
      keepStepProgress(saved, [{ ...work, progress: undefined }], { status: 'ready' })
    ).toEqual([work]);
  });

  it('keeps a done step done when it leaves its group', () => {
    const done = { ...work, status: 'done' as const, timeSpentSeconds: 40, finishedRounds: 2 };
    const saved = { status: 'ready' as const, steps: [{ ...done, groupId: 'round' }] };

    expect(keepStepProgress(saved, [work], { status: 'ready' })).toEqual([done]);
  });

  it('brings a deleted done step back as Done with its time spent', () => {
    const progress = {
      status: 'done' as const,
      timeSpentSeconds: 720,
      finishedRounds: 1,
      finishedLoops: 0,
    };
    const saved = { status: 'ready' as const, steps: [pushUps] };

    const [restored] = keepStepProgress(saved, [{ ...work, progress }], { status: 'ready' });

    expect(restored).toEqual({ ...work, ...progress });
  });

  it('never completes a saved step from the progress in an edit', () => {
    const progress = {
      status: 'done' as const,
      timeSpentSeconds: 720,
      finishedRounds: 1,
      finishedLoops: 0,
    };
    const saved = { status: 'ready' as const, steps: [work] };

    expect(keepStepProgress(saved, [{ ...work, progress }], { status: 'ready' })).toEqual([work]);
  });
});
