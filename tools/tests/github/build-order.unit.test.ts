import { describe, expect, it } from 'vitest';

import { sortInBuildOrder } from '../../github/build-order.domain';

describe('the build order of tickets', () => {
  it('puts all of one milestone before the next, by title', () => {
    const sorted = sortInBuildOrder([
      { number: 191, milestone: '5. Alpha 1', status: 'Todo' },
      { number: 64, milestone: '3. Alpha 0', status: 'Todo' },
      { number: 732, milestone: '2. Harness', status: 'Todo' },
    ]);

    expect(sorted.map(ticket => ticket.number)).toEqual([732, 64, 191]);
  });

  it('puts In Progress first within a milestone, then Todo, then the others', () => {
    const sorted = sortInBuildOrder([
      { number: 1, milestone: '3. Alpha 0', status: 'Done' },
      { number: 2, milestone: '3. Alpha 0', status: 'Todo' },
      { number: 3, milestone: '3. Alpha 0', status: 'In Progress' },
      { number: 4, milestone: '5. Alpha 1', status: 'In Progress' },
    ]);

    expect(sorted.map(ticket => ticket.number)).toEqual([3, 2, 1, 4]);
  });

  it('keeps the order of the project among equal tickets', () => {
    const sorted = sortInBuildOrder([
      { number: 759, milestone: '3. Alpha 0', status: 'Todo' },
      { number: 140, milestone: '3. Alpha 0', status: 'Todo' },
      { number: 195, milestone: '3. Alpha 0', status: 'Todo' },
    ]);

    expect(sorted.map(ticket => ticket.number)).toEqual([759, 140, 195]);
  });

  it('puts tickets without a milestone last', () => {
    const sorted = sortInBuildOrder([
      { number: 1, milestone: null, status: 'In Progress' },
      { number: 2, milestone: '9. Release 1', status: 'Todo' },
    ]);

    expect(sorted.map(ticket => ticket.number)).toEqual([2, 1]);
  });
});
