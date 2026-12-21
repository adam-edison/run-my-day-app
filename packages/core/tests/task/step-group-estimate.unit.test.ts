import { describe, expect, it } from 'vitest';

import { isTaskTooLong, toTaskEstimateSeconds } from '../../src/task/task-estimate.helpers';

describe('step group estimates', () => {
  it('counts a group total as step estimates times step loops times group loops', () => {
    const estimate = toTaskEstimateSeconds(
      [
        { estimateSeconds: 20, loopCount: 1, groupId: 'g1' },
        { estimateSeconds: 10, loopCount: 1, groupId: 'g1' },
        { estimateSeconds: 60, loopCount: 1, groupId: null },
      ],
      [{ id: 'g1', loopCount: 8 }]
    );

    expect(estimate).toBe(300);
  });

  it('finds a task too long when the loops of its group take it past 24 hours', () => {
    const tooLong = isTaskTooLong(
      [{ estimateSeconds: 10800, loopCount: 1, groupId: 'g1' }],
      [{ id: 'g1', loopCount: 9 }]
    );

    expect(tooLong).toBe(true);
  });
});
