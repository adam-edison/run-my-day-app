import { describe, expect, it } from 'vitest';

import { toEditedFilter } from '../../src/task-view-builder/filter-edits.helpers';
import type { TaskViewGroup } from '../../src/task-view/task-view.domain';

describe('nested task view filter groups', () => {
  it('adds a group inside a group, edits its condition, and adds no fourth level', () => {
    const empty: TaskViewGroup = { type: 'group', match: 'all', conditions: [] };

    const outer = toEditedFilter(empty, { type: 'groupAdded', groupPath: [] });
    const inner = toEditedFilter(outer, { type: 'groupAdded', groupPath: [0] });
    const fourth = toEditedFilter(inner, { type: 'groupAdded', groupPath: [0, 1] });
    const edited = toEditedFilter(inner, {
      type: 'conditionChanged',
      place: { groupPath: [0, 1], index: 0 },
      change: { type: 'property', property: 'steps' },
    });

    expect(fourth).toEqual(inner);
    expect(edited).toEqual({
      type: 'group',
      match: 'all',
      conditions: [
        {
          type: 'group',
          match: 'all',
          conditions: [
            { type: 'condition', property: 'title', operator: 'contains', value: '' },
            {
              type: 'group',
              match: 'all',
              conditions: [{ type: 'condition', property: 'steps', operator: 'is' }],
            },
          ],
        },
      ],
    });
  });

  it('removes the third-level group with its last condition, and then the empty second level', () => {
    const filter: TaskViewGroup = {
      type: 'group',
      match: 'all',
      conditions: [
        {
          type: 'group',
          match: 'any',
          conditions: [
            {
              type: 'group',
              match: 'all',
              conditions: [{ type: 'condition', property: 'repeat', operator: 'is', value: true }],
            },
          ],
        },
      ],
    };

    const removed = toEditedFilter(filter, {
      type: 'itemRemoved',
      place: { groupPath: [0, 0], index: 0 },
    });

    expect(removed).toEqual({ type: 'group', match: 'all', conditions: [] });
  });

  it('clears the value of Steps is 3', () => {
    const filter: TaskViewGroup = {
      type: 'group',
      match: 'all',
      conditions: [{ type: 'condition', property: 'steps', operator: 'is', value: 3 }],
    };

    const cleared = toEditedFilter(filter, {
      type: 'conditionChanged',
      place: { groupPath: [], index: 0 },
      change: { type: 'valueCleared' },
    });

    expect(cleared.conditions).toEqual([{ type: 'condition', property: 'steps', operator: 'is' }]);
  });
});
