import { describe, expect, it } from 'vitest';

import { isDoneStepChanged } from '../../src/task/task-progress.helpers';

describe('a done step cannot be changed', () => {
  it('refuses renaming or deleting the done "Dishes", and allows renaming the open "Counters"', () => {
    const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const countersId = '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60';
    const savedSteps = [
      {
        id: dishesId,
        title: 'Dishes',
        estimateSeconds: 600,
        status: 'done' as const,
        timeSpentSeconds: 720,
      },
      {
        id: countersId,
        title: 'Counters',
        estimateSeconds: 300,
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
    ];

    const renamedDishes = [
      { id: dishesId, title: 'Wash dishes', estimateSeconds: 600 },
      { id: countersId, title: 'Counters', estimateSeconds: 300 },
    ];
    const deletedDishes = [{ id: countersId, title: 'Counters', estimateSeconds: 300 }];
    const renamedCounters = [
      { id: dishesId, title: 'Dishes', estimateSeconds: 600 },
      { id: countersId, title: 'Wipe counters', estimateSeconds: 300 },
    ];

    expect(isDoneStepChanged(savedSteps, renamedDishes)).toBe(true);
    expect(isDoneStepChanged(savedSteps, deletedDishes)).toBe(true);
    expect(isDoneStepChanged(savedSteps, renamedCounters)).toBe(false);
  });

  it('refuses a new estimate for a done step', () => {
    const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const savedSteps = [
      {
        id: dishesId,
        title: 'Dishes',
        estimateSeconds: 600,
        status: 'done' as const,
        timeSpentSeconds: 720,
      },
    ];

    const longerDishes = [{ id: dishesId, title: 'Dishes', estimateSeconds: 900 }];

    expect(isDoneStepChanged(savedSteps, longerDishes)).toBe(true);
  });
});
