import { describe, expect, it } from 'vitest';

import { toTaskSummaryText } from '../../src/task/task-estimate.helpers';

describe('task summary', () => {
  it('counts the steps of one task and adds their estimates', () => {
    const steps = [{ estimateSeconds: 60 }, { estimateSeconds: 120 }, { estimateSeconds: 900 }];

    expect(toTaskSummaryText(steps)).toBe('3 steps · 18 min');
  });

  it('uses the singular for one step', () => {
    expect(toTaskSummaryText([{ estimateSeconds: 60 }])).toBe('1 step · 1 min');
  });
});
