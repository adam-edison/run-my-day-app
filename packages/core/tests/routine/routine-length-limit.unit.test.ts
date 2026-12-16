import { describe, expect, it } from 'vitest';

import { toRoutineEstimateSeconds } from '../../src/routine/routine-estimate.helpers';
import { findSaveProblems } from '../../src/routine/routine-nesting.helpers';

describe('the 24-hour limit of the Evening routine', () => {
  it('saves Evening routine at 23 h, counting the loops of Wash and the Reading routine', () => {
    const dishes = { task: { steps: [{ estimateSeconds: 20 * 60, loopCount: 3 }] } };
    const read = { task: { steps: [{ estimateSeconds: 22 * 3600, loopCount: 1 }] } };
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
    const dishes = { task: { steps: [{ estimateSeconds: 20 * 60, loopCount: 3 }] } };
    const read = { task: { steps: [{ estimateSeconds: 22 * 3600, loopCount: 1 }] } };
    const journal = { task: { steps: [{ estimateSeconds: 3601, loopCount: 1 }] } };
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
    const dishes = { task: { steps: [{ estimateSeconds: 20 * 60, loopCount: 3 }] } };
    const read = { task: { steps: [{ estimateSeconds: 22 * 3600, loopCount: 1 }] } };
    const journal = { task: { steps: [{ estimateSeconds: 3601, loopCount: 1 }] } };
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
