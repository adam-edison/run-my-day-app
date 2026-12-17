import { describe, expect, it } from 'vitest';

import { toEditedSorts } from '../../src/task-view-builder/sort-edits.helpers';

describe('editing task view sorts', () => {
  it('adds Due ascending, turns it descending, and removes Priority', () => {
    const added = toEditedSorts([{ property: 'priority', direction: 'ascending' }], {
      type: 'sortAdded',
      property: 'due',
    });
    const turned = toEditedSorts(added, {
      type: 'sortChanged',
      index: 1,
      sort: { property: 'due', direction: 'descending' },
    });
    const removed = toEditedSorts(turned, { type: 'sortRemoved', index: 0 });

    expect(removed).toEqual([{ property: 'due', direction: 'descending' }]);
  });

  it('adds no second Priority sort, and does not turn Due into Priority when Priority is sorted', () => {
    const sorts = [
      { property: 'priority' as const, direction: 'ascending' as const },
      { property: 'due' as const, direction: 'ascending' as const },
    ];

    const added = toEditedSorts(sorts, { type: 'sortAdded', property: 'priority' });
    const changed = toEditedSorts(sorts, {
      type: 'sortChanged',
      index: 1,
      sort: { property: 'priority', direction: 'descending' },
    });

    expect(added).toEqual(sorts);
    expect(changed).toEqual(sorts);
  });
});
