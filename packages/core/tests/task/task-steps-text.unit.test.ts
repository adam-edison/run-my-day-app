import { describe, expect, it } from 'vitest';

import { toTaskStepsText } from '../../src/task/task-steps-text.helpers';

describe('text next to the "Steps" heading', () => {
  it('counts the steps and adds their lengths, with the loops of a group', () => {
    const steps = [
      { estimateSeconds: 300, loopCount: 1, groupId: null, status: 'ready' as const },
      { estimateSeconds: 180, loopCount: 1, groupId: 'set', status: 'ready' as const },
    ];

    expect(toTaskStepsText(steps, [{ id: 'set', loopCount: 3 }])).toBe('2 steps, 14 min');
  });

  it('says how many steps are done while some are left', () => {
    const steps = [
      { estimateSeconds: 300, loopCount: 1, groupId: null, status: 'done' as const },
      { estimateSeconds: 120, loopCount: 1, groupId: null, status: 'ready' as const },
      { estimateSeconds: 60, loopCount: 1, groupId: null, status: 'ready' as const },
    ];

    expect(toTaskStepsText(steps, [])).toBe('1 of 3 steps, 8 min');
  });

  it('shows only the count when every step is done', () => {
    const steps = [{ estimateSeconds: 60, loopCount: 1, groupId: null, status: 'done' as const }];

    expect(toTaskStepsText(steps, [])).toBe('1 step, 1 min');
  });
});
