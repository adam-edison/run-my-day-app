import { describe, expect, it } from 'vitest';

import {
  countRoutineTasks,
  toRoutineEstimateSeconds,
} from '../../src/routine/routine-estimate.helpers';

describe('routine estimate', () => {
  it('is the sum of the estimates of the tasks of Morning routine', () => {
    const entries = [
      {
        loopCount: 1,
        task: { title: 'Shower', steps: [{ title: 'Shower', estimateSeconds: 600 }] },
      },
      {
        loopCount: 1,
        task: {
          title: 'Pack gym bag',
          steps: [
            { title: 'Towel', estimateSeconds: 60 },
            { title: 'Shoes', estimateSeconds: 240 },
          ],
        },
      },
      {
        loopCount: 1,
        task: { title: 'Vitamins', steps: [{ title: 'Vitamins', estimateSeconds: 60 }] },
      },
    ];

    expect(toRoutineEstimateSeconds(entries)).toBe(960);
  });

  it('counts a task twice when it is two entries of the routine', () => {
    const water = { title: 'Drink water', steps: [{ title: 'Drink water', estimateSeconds: 60 }] };
    const entries = [
      { loopCount: 1, task: water },
      { loopCount: 1, task: water },
    ];

    expect(toRoutineEstimateSeconds(entries)).toBe(120);
  });

  it('adds the estimate and the tasks of Cleaning routine inside Morning routine', () => {
    const cleaning = {
      entries: [
        {
          loopCount: 1,
          task: { title: 'Wipe counter', steps: [{ title: 'Wipe', estimateSeconds: 120 }] },
        },
        {
          loopCount: 1,
          task: { title: 'Sweep', steps: [{ title: 'Sweep', estimateSeconds: 300 }] },
        },
      ],
    };
    const entries = [
      {
        loopCount: 1,
        task: { title: 'Shower', steps: [{ title: 'Shower', estimateSeconds: 600 }] },
      },
      { loopCount: 1, routine: cleaning },
    ];

    expect(toRoutineEstimateSeconds(entries)).toBe(1020);
    expect(countRoutineTasks(entries)).toBe(3);
  });

  it('multiplies the Workout routine estimate by the 3 loops of Circuit routine', () => {
    const pushUps = {
      title: 'Push-up task',
      steps: [{ title: '10 push-ups', estimateSeconds: 120 }],
    };
    const circuit = { entries: [{ loopCount: 1, task: pushUps }] };
    const workout = [{ loopCount: 3, routine: circuit }];

    expect(toRoutineEstimateSeconds(workout)).toBe(360);
  });

  it('multiplies the loops of a looped task inside a looped routine', () => {
    const plank = { title: 'Plank', steps: [{ title: 'Plank', estimateSeconds: 60 }] };
    const core = { entries: [{ loopCount: 2, task: plank }] };
    const entries = [{ loopCount: 4, routine: core }];

    expect(toRoutineEstimateSeconds(entries)).toBe(480);
  });

  it('is zero for a routine with no entries', () => {
    expect(toRoutineEstimateSeconds([])).toBe(0);
  });
});
