import { describe, expect, it } from 'vitest';

import { keepStepSettings } from '../../src/task/task-progress.helpers';

describe('loop counts on save', () => {
  it('keeps the saved loop count of a step saved without one, and gives a new step 1 loop', () => {
    const plankId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const savedSteps = [
      {
        id: plankId,
        title: 'Plank',
        estimateSeconds: 60,
        loopCount: 3,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];
    const stepRequests = [
      { id: plankId, title: 'Side plank', estimateSeconds: 60, groupId: null },
      { title: 'Rest', estimateSeconds: 30, groupId: null },
      {
        title: '10 push-ups',
        estimateSeconds: 120,
        loopCount: 2,
        waitForDone: false,
        groupId: null,
      },
    ];

    expect(keepStepSettings(savedSteps, stepRequests)).toEqual([
      {
        id: plankId,
        title: 'Side plank',
        estimateSeconds: 60,
        loopCount: 3,
        waitForDone: false,
        groupId: null,
      },
      {
        title: 'Rest',
        estimateSeconds: 30,
        loopCount: 1,
        waitForDone: false,
        runsInBackground: false,
        groupId: null,
      },
      {
        title: '10 push-ups',
        estimateSeconds: 120,
        loopCount: 2,
        waitForDone: false,
        runsInBackground: false,
        groupId: null,
      },
    ]);
  });
});
