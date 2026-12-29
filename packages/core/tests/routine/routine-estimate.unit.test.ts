import { describe, expect, it } from 'vitest';

import { toRoutineEstimateSeconds } from '../../src/routine/routine-estimate.helpers';

describe('routine estimate', () => {
  it('is the sum of the estimates of the Morning routine task entries', () => {
    const entries = [
      { task: { groups: [], steps: [{ estimateSeconds: 600, loopCount: 1, groupId: null }] } },
      {
        task: {
          groups: [],
          steps: [
            { estimateSeconds: 120, loopCount: 1, groupId: null },
            { estimateSeconds: 180, loopCount: 1, groupId: null },
          ],
        },
      },
      { task: { groups: [], steps: [{ estimateSeconds: 60, loopCount: 1, groupId: null }] } },
    ];

    expect(toRoutineEstimateSeconds(entries)).toBe(960);
  });

  it('counts a task twice when it is an entry twice', () => {
    const vitamins = { groups: [], steps: [{ estimateSeconds: 60, loopCount: 1, groupId: null }] };
    const entries = [{ task: vitamins }, { task: vitamins }];

    expect(toRoutineEstimateSeconds(entries)).toBe(120);
  });

  it('includes the estimate of a routine inside it', () => {
    const cleaning = {
      id: 'cleaning',
      name: 'Cleaning routine',
      entries: [
        { task: { groups: [], steps: [{ estimateSeconds: 300, loopCount: 1, groupId: null }] } },
        { task: { groups: [], steps: [{ estimateSeconds: 600, loopCount: 1, groupId: null }] } },
      ],
    };
    const entries = [
      { task: { groups: [], steps: [{ estimateSeconds: 900, loopCount: 1, groupId: null }] } },
      { routine: cleaning },
    ];

    expect(toRoutineEstimateSeconds(entries)).toBe(1800);
  });

  it('counts the 3 loops of Wash dishes and the 22 hours of Reading routine inside Evening routine', () => {
    const dishes = {
      task: { groups: [], steps: [{ estimateSeconds: 20 * 60, loopCount: 3, groupId: null }] },
    };
    const read = {
      task: { groups: [], steps: [{ estimateSeconds: 22 * 3600, loopCount: 1, groupId: null }] },
    };
    const reading = { id: 'reading', name: 'Reading routine', entries: [read] };

    expect(toRoutineEstimateSeconds([dishes, { routine: reading }])).toBe(23 * 3600);
  });

  it('is zero for a routine with no entries', () => {
    expect(toRoutineEstimateSeconds([])).toBe(0);
  });
});
