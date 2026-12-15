import { describe, expect, it } from 'vitest';

import { toRoutineSummaryText, toTaskSummaryText } from '../../src/routine/routine-summary.helpers';

describe('routine summary', () => {
  it('counts the tasks, every step of every task, and the estimate', () => {
    const entries = [
      { task: { steps: [{ estimateSeconds: 3600 }, { estimateSeconds: 1800 }] } },
      { task: { steps: [{ estimateSeconds: 900 }, { estimateSeconds: 300 }] } },
      { task: { steps: [{ estimateSeconds: 300 }] } },
    ];

    expect(toRoutineSummaryText(entries)).toBe('3 tasks · 5 steps · 1 h 55 min');
  });

  it('uses the singular for one task with one step', () => {
    const entries = [{ task: { steps: [{ estimateSeconds: 300 }] } }];

    expect(toRoutineSummaryText(entries)).toBe('1 task · 1 step · 5 min');
  });

  it('shows zeros for a routine with no entries', () => {
    expect(toRoutineSummaryText([])).toBe('0 tasks · 0 steps · 0 min');
  });
});

describe('task entry summary', () => {
  it('counts the steps of one task and adds their estimates', () => {
    const steps = [{ estimateSeconds: 60 }, { estimateSeconds: 120 }, { estimateSeconds: 900 }];

    expect(toTaskSummaryText(steps)).toBe('3 steps · 18 min');
  });

  it('uses the singular for one step', () => {
    expect(toTaskSummaryText([{ estimateSeconds: 60 }])).toBe('1 step · 1 min');
  });
});
