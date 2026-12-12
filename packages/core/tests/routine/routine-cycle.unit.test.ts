import { describe, expect, it } from 'vitest';

import { findRoutineCycle, toRoutineCycleMessage } from '../../src/routine/routine-cycle.helpers';

describe('routine cycle', () => {
  it('refuses Morning routine containing itself directly', () => {
    const morning = { id: 'morning', name: 'Morning routine', entries: [] };
    const draft = { ...morning, entries: [{ routine: morning }] };

    const cycle = findRoutineCycle(draft);

    expect(cycle).toEqual(['Morning routine', 'Morning routine']);
    expect(toRoutineCycleMessage(cycle)).toBe(
      'Morning routine would contain itself: Morning routine → Morning routine.'
    );
  });

  it('refuses Morning routine containing itself through Cleaning routine', () => {
    const morning = { id: 'morning', name: 'Morning routine', entries: [] };
    const cleaning = {
      id: 'cleaning',
      name: 'Cleaning routine',
      entries: [{ task: { title: 'Wipe counter' } }, { routine: morning }],
    };
    const draft = { ...morning, entries: [{ routine: cleaning }] };

    const cycle = findRoutineCycle(draft);

    expect(cycle).toEqual(['Morning routine', 'Cleaning routine', 'Morning routine']);
    expect(toRoutineCycleMessage(cycle)).toBe(
      'Morning routine would contain itself: ' +
        'Morning routine → Cleaning routine → Morning routine.'
    );
  });

  it('accepts Cleaning routine in Morning routine directly and through Evening routine', () => {
    const cleaning = {
      id: 'cleaning',
      name: 'Cleaning routine',
      entries: [{ task: { title: 'Wipe counter' } }],
    };
    const evening = { id: 'evening', name: 'Evening routine', entries: [{ routine: cleaning }] };
    const draft = {
      id: 'morning',
      name: 'Morning routine',
      entries: [{ routine: cleaning }, { routine: evening }],
    };

    expect(findRoutineCycle(draft)).toEqual([]);
  });
});
