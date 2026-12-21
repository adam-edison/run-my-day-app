import { describe, expect, it } from 'vitest';

import { isDoneStepChanged } from '../../src/task/task-progress.helpers';

describe('a done step cannot be changed', () => {
  it('refuses renaming the done "Dishes", and allows moving it, deleting it, and renaming "Counters"', () => {
    const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const countersId = '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60';
    const savedSteps = [
      {
        id: dishesId,
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'done' as const,
        timeSpentSeconds: 720,
        finishedRounds: 0,
        finishedLoops: 0,
      },
      {
        id: countersId,
        title: 'Counters',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    const renamedDishes = [
      {
        id: dishesId,
        title: 'Wash dishes',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
      },
      {
        id: countersId,
        title: 'Counters',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
      },
    ];
    const deletedDishes = [
      {
        id: countersId,
        title: 'Counters',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
      },
    ];
    const movedDishes = [
      {
        id: countersId,
        title: 'Counters',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
      },
      {
        id: dishesId,
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
      },
    ];
    const renamedCounters = [
      {
        id: dishesId,
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
      },
      {
        id: countersId,
        title: 'Wipe counters',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
      },
    ];

    expect(isDoneStepChanged(savedSteps, renamedDishes)).toBe(true);
    expect(isDoneStepChanged(savedSteps, movedDishes)).toBe(false);
    expect(isDoneStepChanged(savedSteps, deletedDishes)).toBe(false);
    expect(isDoneStepChanged(savedSteps, renamedCounters)).toBe(false);
  });

  it('refuses a new estimate for a done step', () => {
    const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const savedSteps = [
      {
        id: dishesId,
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'done' as const,
        timeSpentSeconds: 720,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    const longerDishes = [
      {
        id: dishesId,
        title: 'Dishes',
        estimateSeconds: 900,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
      },
    ];

    expect(isDoneStepChanged(savedSteps, longerDishes)).toBe(true);
  });

  it('refuses a new loop count for a done step', () => {
    const plankId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const savedSteps = [
      {
        id: plankId,
        title: 'Plank',
        estimateSeconds: 60,
        loopCount: 3,
        waitForDone: false,
        groupId: null,
        status: 'done' as const,
        timeSpentSeconds: 60,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    const morePlanks = [
      {
        id: plankId,
        title: 'Plank',
        estimateSeconds: 60,
        loopCount: 4,
        waitForDone: false,
        groupId: null,
      },
    ];

    expect(isDoneStepChanged(savedSteps, morePlanks)).toBe(true);
  });
});
