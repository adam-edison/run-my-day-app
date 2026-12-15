import { describe, expect, it } from 'vitest';

import { toEditedFilter } from '../../src/task-view-builder/filter-edits.helpers';
import { toEditedSorts } from '../../src/task-view-builder/sort-edits.helpers';
import type { TaskViewGroup } from '../../src/task-view/task-view.domain';

describe('editing a task view filter', () => {
  it('adds a title condition that matches every task, then a group with one condition', () => {
    const empty: TaskViewGroup = { type: 'group', match: 'all', conditions: [] };

    const withCondition = toEditedFilter(empty, { type: 'conditionAdded', groupIndex: null });
    const withGroup = toEditedFilter(withCondition, { type: 'groupAdded' });

    expect(withGroup).toEqual({
      type: 'group',
      match: 'all',
      conditions: [
        { type: 'condition', property: 'title', operator: 'contains', value: '' },
        {
          type: 'group',
          match: 'all',
          conditions: [{ type: 'condition', property: 'title', operator: 'contains', value: '' }],
        },
      ],
    });
  });

  it('resets the operator and value when the field changes to Status', () => {
    const filter: TaskViewGroup = {
      type: 'group',
      match: 'all',
      conditions: [{ type: 'condition', property: 'title', operator: 'contains', value: 'rent' }],
    };

    const edited = toEditedFilter(filter, {
      type: 'conditionChanged',
      place: { groupIndex: null, index: 0 },
      change: { type: 'property', property: 'status' },
    });

    expect(edited.conditions).toEqual([
      { type: 'condition', property: 'status', operator: 'is', value: 'inbox' },
    ]);
  });

  it('keeps the text when the operator changes to Starts with, and drops it for Is empty', () => {
    const filter: TaskViewGroup = {
      type: 'group',
      match: 'all',
      conditions: [{ type: 'condition', property: 'title', operator: 'contains', value: 'rent' }],
    };
    const place = { groupIndex: null, index: 0 };

    const startsWith = toEditedFilter(filter, {
      type: 'conditionChanged',
      place,
      change: { type: 'operator', operator: 'startsWith' },
    });
    const isEmpty = toEditedFilter(startsWith, {
      type: 'conditionChanged',
      place,
      change: { type: 'operator', operator: 'isEmpty' },
    });

    expect(startsWith.conditions).toEqual([
      { type: 'condition', property: 'title', operator: 'startsWith', value: 'rent' },
    ]);
    expect(isEmpty.conditions).toEqual([
      { type: 'condition', property: 'title', operator: 'isEmpty' },
    ]);
  });

  it('switches a group to Or, and removes the group with its last condition', () => {
    const filter: TaskViewGroup = {
      type: 'group',
      match: 'all',
      conditions: [
        { type: 'condition', property: 'repeat', operator: 'is', value: true },
        {
          type: 'group',
          match: 'all',
          conditions: [{ type: 'condition', property: 'steps', operator: 'greaterThan', value: 2 }],
        },
      ],
    };

    const anyMatch = toEditedFilter(filter, { type: 'matchChanged', groupIndex: 1, match: 'any' });
    const removed = toEditedFilter(anyMatch, {
      type: 'itemRemoved',
      place: { groupIndex: 1, index: 0 },
    });

    expect(anyMatch.conditions[1]).toMatchObject({ type: 'group', match: 'any' });
    expect(removed.conditions).toEqual([
      { type: 'condition', property: 'repeat', operator: 'is', value: true },
    ]);
  });
});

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
});
