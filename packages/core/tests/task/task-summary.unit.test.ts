import { describe, expect, it } from 'vitest';

import { toTaskSummaryText } from '../../src/task/task-estimate.helpers';

describe('task summary', () => {
  it('counts the steps of one task and adds their estimates', () => {
    const steps = [
      { estimateSeconds: 60, loopCount: 1, groupId: null },
      { estimateSeconds: 120, loopCount: 1, groupId: null },
      { estimateSeconds: 900, loopCount: 1, groupId: null },
    ];

    expect(toTaskSummaryText(steps)).toBe('3 steps · 18 min');
  });

  it('uses the singular for one step', () => {
    expect(toTaskSummaryText([{ estimateSeconds: 60, loopCount: 1, groupId: null }])).toBe(
      '1 step · 1 min'
    );
  });
});
