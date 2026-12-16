import { describe, expect, it } from 'vitest';

import { toRoutineSummaryText } from '../../src/routine/routine-summary.helpers';

describe('routine summary', () => {
  it('counts the tasks, every step of every task, and the estimate', () => {
    const entries = [
      {
        task: {
          steps: [
            { estimateSeconds: 3600, loopCount: 1 },
            { estimateSeconds: 1800, loopCount: 1 },
          ],
        },
      },
      {
        task: {
          steps: [
            { estimateSeconds: 900, loopCount: 1 },
            { estimateSeconds: 300, loopCount: 1 },
          ],
        },
      },
      { task: { steps: [{ estimateSeconds: 300, loopCount: 1 }] } },
    ];

    expect(toRoutineSummaryText(entries)).toBe('3 tasks · 5 steps · 1 h 55 min');
  });

  it('uses the singular for one task with one step', () => {
    const entries = [{ task: { steps: [{ estimateSeconds: 300, loopCount: 1 }] } }];

    expect(toRoutineSummaryText(entries)).toBe('1 task · 1 step · 5 min');
  });

  it('shows zeros for a routine with no entries', () => {
    expect(toRoutineSummaryText([])).toBe('0 tasks · 0 steps · 0 min');
  });
});
