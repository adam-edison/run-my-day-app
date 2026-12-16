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

  it('refuses a routine of 24 hours and 1 second', () => {
    const entries = [
      { task: { steps: [{ estimateSeconds: 86_000, loopCount: 1 }] } },
      { task: { steps: [{ estimateSeconds: 401, loopCount: 1 }] } },
    ];

    expect(isRoutineTooLong(entries)).toBe(true);
  });
});
