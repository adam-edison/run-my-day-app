import { describe, expect, it } from 'vitest';

import {
  isRoutineTooLong,
  toRoutineEstimateSeconds,
} from '../../src/routine/routine-estimate.helpers';

describe('routine estimate', () => {
  it('is the sum of the estimates of the Morning routine task entries', () => {
    const entries = [
      { task: { steps: [{ estimateSeconds: 600, loopCount: 1 }] } },
      {
        task: {
          steps: [
            { estimateSeconds: 120, loopCount: 1 },
            { estimateSeconds: 180, loopCount: 1 },
          ],
        },
      },
      { task: { steps: [{ estimateSeconds: 60, loopCount: 1 }] } },
    ];

    expect(toRoutineEstimateSeconds(entries)).toBe(960);
  });

  it('counts a task twice when it is an entry twice', () => {
    const vitamins = { steps: [{ estimateSeconds: 60, loopCount: 1 }] };
    const entries = [{ task: vitamins }, { task: vitamins }];

    expect(toRoutineEstimateSeconds(entries)).toBe(120);
  });

  it('includes the estimate of a routine inside it', () => {
    const cleaning = {
      id: 'cleaning',
      name: 'Cleaning routine',
      entries: [
        { task: { steps: [{ estimateSeconds: 300, loopCount: 1 }] } },
        { task: { steps: [{ estimateSeconds: 600, loopCount: 1 }] } },
      ],
    };
    const entries = [
      { task: { steps: [{ estimateSeconds: 900, loopCount: 1 }] } },
      { routine: cleaning },
    ];

    expect(toRoutineEstimateSeconds(entries)).toBe(1800);
  });

  it('is zero for a routine with no entries', () => {
    expect(toRoutineEstimateSeconds([])).toBe(0);
  });
});

describe('routine length limit', () => {
  it('accepts a routine of exactly 24 hours', () => {
    const entries = [
      { task: { steps: [{ estimateSeconds: 86_000, loopCount: 1 }] } },
      { task: { steps: [{ estimateSeconds: 400, loopCount: 1 }] } },
    ];

    expect(isRoutineTooLong(entries)).toBe(false);
  });

  it('refuses a routine that passes 24 hours through a routine inside it', () => {
    const inner = {
      id: 'inner',
      name: 'Inner routine',
      entries: [{ task: { steps: [{ estimateSeconds: 401, loopCount: 1 }] } }],
    };
    const entries = [
      { task: { steps: [{ estimateSeconds: 86_000, loopCount: 1 }] } },
      { routine: inner },
    ];

    expect(isRoutineTooLong(entries)).toBe(true);
  });

  it('refuses a routine of 24 hours and 1 second', () => {
    const entries = [
      { task: { steps: [{ estimateSeconds: 86_000, loopCount: 1 }] } },
      { task: { steps: [{ estimateSeconds: 401, loopCount: 1 }] } },
    ];

    expect(isRoutineTooLong(entries)).toBe(true);
  });
});
