import { describe, expect, it } from 'vitest';

import { findRoutinesTooLongWithTask } from '../../src/routine/routine-nesting.helpers';

describe('routine length limit on a task save', () => {
  it('refuses a Read task change that makes Evening routine 24 h 0 min 1 s through Reading routine', () => {
    const read = {
      id: 'read',
      groups: [],
      steps: [{ estimateSeconds: 79_200, loopCount: 1, groupId: null }],
    };
    const dishes = {
      id: 'dishes',
      groups: [],
      steps: [{ estimateSeconds: 1200, loopCount: 3, groupId: null }],
    };
    const reading = { id: 'reading', name: 'Reading routine', entries: [{ task: read }] };
    const evening = {
      id: 'evening',
      name: 'Evening routine',
      entries: [{ task: dishes }, { routine: reading }],
    };
    const longerRead = {
      id: 'read',
      groups: [],
      steps: [{ estimateSeconds: 82_801, loopCount: 1, groupId: null }],
    };

    expect(findRoutinesTooLongWithTask([evening, reading], longerRead)).toEqual([
      'Evening routine',
    ]);
  });

  it('accepts a Read task change that makes Evening routine exactly 24 hours', () => {
    const read = {
      id: 'read',
      groups: [],
      steps: [{ estimateSeconds: 79_200, loopCount: 1, groupId: null }],
    };
    const dishes = {
      id: 'dishes',
      groups: [],
      steps: [{ estimateSeconds: 1200, loopCount: 3, groupId: null }],
    };
    const reading = { id: 'reading', name: 'Reading routine', entries: [{ task: read }] };
    const evening = {
      id: 'evening',
      name: 'Evening routine',
      entries: [{ task: dishes }, { routine: reading }],
    };
    const longerRead = {
      id: 'read',
      groups: [],
      steps: [{ estimateSeconds: 82_800, loopCount: 1, groupId: null }],
    };

    expect(findRoutinesTooLongWithTask([evening, reading], longerRead)).toEqual([]);
  });

  it('names every routine that would pass 24 hours, and counts each entry of the task', () => {
    const rest = {
      id: 'rest',
      groups: [],
      steps: [{ estimateSeconds: 36_000, loopCount: 1, groupId: null }],
    };
    const evening = {
      id: 'evening',
      name: 'Evening routine',
      entries: [{ task: rest }, { task: rest }],
    };
    const weekend = { id: 'weekend', name: 'Weekend routine', entries: [{ routine: evening }] };
    const longerRest = {
      id: 'rest',
      groups: [],
      steps: [{ estimateSeconds: 43_201, loopCount: 1, groupId: null }],
    };

    expect(findRoutinesTooLongWithTask([evening, weekend], longerRest)).toEqual([
      'Evening routine',
      'Weekend routine',
    ]);
  });

  it('ignores a routine that does not hold the task', () => {
    const walk = {
      id: 'walk',
      groups: [],
      steps: [{ estimateSeconds: 600, loopCount: 1, groupId: null }],
    };
    const morning = { id: 'morning', name: 'Morning routine', entries: [{ task: walk }] };
    const longRest = {
      id: 'rest',
      groups: [],
      steps: [{ estimateSeconds: 86_400, loopCount: 1, groupId: null }],
    };

    expect(findRoutinesTooLongWithTask([morning], longRest)).toEqual([]);
  });
});
