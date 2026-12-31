import { describe, expect, it } from 'vitest';

import { applyStepDone } from '../../src/sync/task-device-changes.helpers';
import { toMoment } from '../_fixtures/task/device-moment';
import { toCleanKitchen } from '../_fixtures/task/task-completion';

const lastStep = { stepId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e02', timeSpentSeconds: 60 };
const lastPlace = { roundCount: 1, loopCount: 1, isLastOfStep: true, isLastOfTask: true };

describe('a task with extra completions twice in one run', () => {
  it('counts the second play, and does not count the first play again when it is sent twice', () => {
    const task = toCleanKitchen({ due: null, extraCompletions: true });
    const moment = toMoment('2026-12-17T08:00:00.000Z');
    const firstPlay = { ...lastStep, id: task.id, run: { ...lastPlace, completionCount: 0 } };
    const secondPlay = { ...lastStep, id: task.id, run: { ...lastPlace, completionCount: 1 } };

    const first = applyStepDone(task, firstPlay, moment);
    const afterFirst = first.type === 'changed' ? first.task : task;
    const firstAgain = applyStepDone(afterFirst, firstPlay, moment);
    const second = applyStepDone(afterFirst, secondPlay, moment);

    expect(first).toMatchObject({ task: { status: 'ready', completionCount: 1 } });
    expect(firstAgain).toEqual({ type: 'changed', task: afterFirst });
    expect(second).toMatchObject({ task: { status: 'ready', completionCount: 2 } });
  });
});
