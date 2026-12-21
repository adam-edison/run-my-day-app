import { describe, expect, it } from 'vitest';

import {
  isRoutineTooLong,
  toRoutineEstimateSeconds,
} from '../../src/routine/routine-estimate.helpers';
import { findSaveProblems } from '../../src/routine/routine-nesting.helpers';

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

  it('is zero for a routine with no entries', () => {
    expect(toRoutineEstimateSeconds([])).toBe(0);
  });
});

describe('routine length limit', () => {
  it('accepts a routine of exactly 24 hours', () => {
    const entries = [
      { task: { groups: [], steps: [{ estimateSeconds: 86_000, loopCount: 1, groupId: null }] } },
      { task: { groups: [], steps: [{ estimateSeconds: 400, loopCount: 1, groupId: null }] } },
    ];

    expect(isRoutineTooLong(entries)).toBe(false);
  });

  it('refuses a routine that passes 24 hours through a routine inside it', () => {
    const inner = {
      id: 'inner',
      name: 'Inner routine',
      entries: [
        { task: { groups: [], steps: [{ estimateSeconds: 401, loopCount: 1, groupId: null }] } },
      ],
    };
    const entries = [
      { task: { groups: [], steps: [{ estimateSeconds: 86_000, loopCount: 1, groupId: null }] } },
      { routine: inner },
    ];

    expect(isRoutineTooLong(entries)).toBe(true);
  });

  it('refuses a routine of 24 hours and 1 second', () => {
    const entries = [
      { task: { groups: [], steps: [{ estimateSeconds: 86_000, loopCount: 1, groupId: null }] } },
      { task: { groups: [], steps: [{ estimateSeconds: 401, loopCount: 1, groupId: null }] } },
    ];

    expect(isRoutineTooLong(entries)).toBe(true);
  });

  it('saves Evening routine at 23 h, counting the 3 loops of Wash and the Reading routine inside it', () => {
    const dishes = {
      task: { groups: [], steps: [{ estimateSeconds: 20 * 60, loopCount: 3, groupId: null }] },
    };
    const read = {
      task: { groups: [], steps: [{ estimateSeconds: 22 * 3600, loopCount: 1, groupId: null }] },
    };
    const reading = { id: 'reading', name: 'Reading routine', entries: [read] };
    const evening = {
      id: 'evening',
      name: 'Evening routine',
      entries: [dishes, { routine: reading }],
    };

    expect(toRoutineEstimateSeconds(evening.entries)).toBe(23 * 3600);
    expect(findSaveProblems(evening, [reading, evening])).toEqual([]);
  });

  it('refuses adding Journal to Evening routine, which would be 24 h 0 min 1 s', () => {
    const dishes = {
      task: { groups: [], steps: [{ estimateSeconds: 20 * 60, loopCount: 3, groupId: null }] },
    };
    const read = {
      task: { groups: [], steps: [{ estimateSeconds: 22 * 3600, loopCount: 1, groupId: null }] },
    };
    const journal = {
      task: { groups: [], steps: [{ estimateSeconds: 3601, loopCount: 1, groupId: null }] },
    };
    const reading = { id: 'reading', name: 'Reading routine', entries: [read] };
    const evening = {
      id: 'evening',
      name: 'Evening routine',
      entries: [dishes, { routine: reading }],
    };
    const draft = { ...evening, entries: [...evening.entries, journal] };

    expect(toRoutineEstimateSeconds(draft.entries)).toBe(24 * 3600 + 1);
    expect(findSaveProblems(draft, [reading, evening])).toEqual([
      { rejection: 'tooLong', message: 'A routine can be at most 24 hours.' },
    ]);
  });

  it('refuses adding Journal to Reading routine, naming Evening routine', () => {
    const dishes = {
      task: { groups: [], steps: [{ estimateSeconds: 20 * 60, loopCount: 3, groupId: null }] },
    };
    const read = {
      task: { groups: [], steps: [{ estimateSeconds: 22 * 3600, loopCount: 1, groupId: null }] },
    };
    const journal = {
      task: { groups: [], steps: [{ estimateSeconds: 3601, loopCount: 1, groupId: null }] },
    };
    const reading = { id: 'reading', name: 'Reading routine', entries: [read] };
    const evening = {
      id: 'evening',
      name: 'Evening routine',
      entries: [dishes, { routine: reading }],
    };
    const draft = { ...reading, entries: [read, journal] };

    expect(findSaveProblems(draft, [reading, evening])).toEqual([
      { rejection: 'tooLong', message: 'Evening routine would be longer than 24 hours.' },
    ]);
  });
});
