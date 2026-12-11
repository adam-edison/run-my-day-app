import { describe, expect, it } from 'vitest';

import { toRoutineEstimateSeconds } from '../../src/routine/routine-estimate.helpers';

describe('routine estimate', () => {
  it('is the sum of the estimates of the tasks of Morning routine', () => {
    const entries = [
      { task: { title: 'Shower', steps: [{ title: 'Shower', estimateSeconds: 600 }] } },
      {
        task: {
          title: 'Pack gym bag',
          steps: [
            { title: 'Towel', estimateSeconds: 60 },
            { title: 'Shoes', estimateSeconds: 240 },
          ],
        },
      },
      { task: { title: 'Vitamins', steps: [{ title: 'Vitamins', estimateSeconds: 60 }] } },
    ];

    expect(toRoutineEstimateSeconds(entries)).toBe(960);
  });

  it('counts a task twice when it is two entries of the routine', () => {
    const water = { title: 'Drink water', steps: [{ title: 'Drink water', estimateSeconds: 60 }] };
    const entries = [{ task: water }, { task: water }];

    expect(toRoutineEstimateSeconds(entries)).toBe(120);
  });

  it('is zero for a routine with no entries', () => {
    expect(toRoutineEstimateSeconds([])).toBe(0);
  });
});
