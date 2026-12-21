import { describe, expect, it } from 'vitest';

import {
  toRoutineStepSummaryText,
  toRoutineSummaryText,
} from '../../src/routine/routine-summary.helpers';

describe('routine summary', () => {
  it('counts the tasks, every step of every task, and the estimate', () => {
    const entries = [
      {
        task: {
          groups: [],
          steps: [
            { estimateSeconds: 3600, loopCount: 1, groupId: null },
            { estimateSeconds: 1800, loopCount: 1, groupId: null },
          ],
        },
      },
      {
        task: {
          groups: [],
          steps: [
            { estimateSeconds: 900, loopCount: 1, groupId: null },
            { estimateSeconds: 300, loopCount: 1, groupId: null },
          ],
        },
      },
      { task: { groups: [], steps: [{ estimateSeconds: 300, loopCount: 1, groupId: null }] } },
    ];

    expect(toRoutineSummaryText(entries)).toBe('3 tasks · 5 steps · 1 h 55 min');
  });

  it('counts the tasks and steps inside an included routine', () => {
    const cleaning = {
      id: 'cleaning',
      name: 'Cleaning routine',
      entries: [
        { task: { groups: [], steps: [{ estimateSeconds: 300, loopCount: 1, groupId: null }] } },
        { task: { groups: [], steps: [{ estimateSeconds: 300, loopCount: 1, groupId: null }] } },
      ],
    };
    const entries = [
      { task: { groups: [], steps: [{ estimateSeconds: 300, loopCount: 1, groupId: null }] } },
      { routine: cleaning },
    ];

    expect(toRoutineSummaryText(entries)).toBe('3 tasks · 3 steps · 15 min');
  });

  it('uses the singular for one task with one step', () => {
    const entries = [
      { task: { groups: [], steps: [{ estimateSeconds: 300, loopCount: 1, groupId: null }] } },
    ];

    expect(toRoutineSummaryText(entries)).toBe('1 task · 1 step · 5 min');
  });

  it('shows zeros for a routine with no entries', () => {
    expect(toRoutineSummaryText([])).toBe('0 tasks · 0 steps · 0 min');
  });
});

describe('included routine summary', () => {
  it('counts every step inside the routine and its estimate, as the design shows', () => {
    const kitchen = {
      id: 'kitchen',
      name: 'Kitchen routine',
      entries: [
        {
          task: {
            groups: [],
            steps: [
              { estimateSeconds: 300, loopCount: 1, groupId: null },
              { estimateSeconds: 300, loopCount: 1, groupId: null },
            ],
          },
        },
      ],
    };
    const entries = [
      { task: { groups: [], steps: [{ estimateSeconds: 600, loopCount: 1, groupId: null }] } },
      { routine: kitchen },
    ];

    expect(toRoutineStepSummaryText(entries)).toBe('3 steps · 20 min');
  });
});
