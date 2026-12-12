import { describe, expect, it } from 'vitest';

import {
  countRoutineTasks,
  toRoutineEstimateSeconds,
} from '../../src/routine/routine-estimate.helpers';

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

  it('adds the estimate and the tasks of Cleaning routine inside Morning routine', () => {
    const cleaning = {
      entries: [
        { task: { title: 'Wipe counter', steps: [{ title: 'Wipe', estimateSeconds: 120 }] } },
        { task: { title: 'Sweep', steps: [{ title: 'Sweep', estimateSeconds: 300 }] } },
      ],
    };
    const entries = [
      { task: { title: 'Shower', steps: [{ title: 'Shower', estimateSeconds: 600 }] } },
      { routine: cleaning },
    ];

    expect(toRoutineEstimateSeconds(entries)).toBe(1020);
    expect(countRoutineTasks(entries)).toBe(3);
  });

  it('is zero for a routine with no entries', () => {
    expect(toRoutineEstimateSeconds([])).toBe(0);
  });
});
