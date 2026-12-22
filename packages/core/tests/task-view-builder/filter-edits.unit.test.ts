import { describe, expect, it } from 'vitest';

import { toConditionCount } from '../../src/list-query/filter-edits.helpers';
import { toEditedFilter } from '../../src/task-view-builder/filter-edits.helpers';
import type { TaskViewGroup } from '../../src/task-view/task-view.domain';

describe('editing a task view filter', () => {
  it('adds a Title contains empty condition, then a group with one condition', () => {
    const empty: TaskViewGroup = { type: 'group', match: 'all', conditions: [] };

    const withCondition = toEditedFilter(empty, { type: 'conditionAdded', groupPath: [] });
    const withGroup = toEditedFilter(withCondition, { type: 'groupAdded', groupPath: [] });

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

  it('resets the operator and clears the value when the field changes to Status', () => {
    const filter: TaskViewGroup = {
      type: 'group',
      match: 'all',
      conditions: [{ type: 'condition', property: 'title', operator: 'contains', value: 'rent' }],
    };

    const edited = toEditedFilter(filter, {
      type: 'conditionChanged',
      place: { groupPath: [], index: 0 },
      change: { type: 'property', property: 'status' },
    });

    expect(edited.conditions).toEqual([{ type: 'condition', property: 'status', operator: 'is' }]);
  });

  it('keeps the text when the operator changes to Starts with, and drops it for Is empty', () => {
    const filter: TaskViewGroup = {
      type: 'group',
      match: 'all',
      conditions: [{ type: 'condition', property: 'title', operator: 'contains', value: 'rent' }],
    };
    const place = { groupPath: [], index: 0 };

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

    const anyMatch = toEditedFilter(filter, { type: 'matchChanged', groupPath: [1], match: 'any' });
    const removed = toEditedFilter(anyMatch, {
      type: 'itemRemoved',
      place: { groupPath: [1], index: 0 },
    });

    expect(anyMatch.conditions[1]).toMatchObject({ type: 'group', match: 'any' });
    expect(removed.conditions).toEqual([
      { type: 'condition', property: 'repeat', operator: 'is', value: true },
    ]);
  });
});

describe('editing task view filter groups', () => {
  it('adds a condition inside a group, counts it, removes the whole group, and clears', () => {
    const filter: TaskViewGroup = {
      type: 'group',
      match: 'all',
      conditions: [
        { type: 'condition', property: 'repeat', operator: 'is', value: true },
        {
          type: 'group',
          match: 'any',
          conditions: [{ type: 'condition', property: 'steps', operator: 'greaterThan', value: 2 }],
        },
      ],
    };

    const added = toEditedFilter(filter, { type: 'conditionAdded', groupPath: [1] });
    const removed = toEditedFilter(added, {
      type: 'itemRemoved',
      place: { groupPath: [], index: 1 },
    });
    const cleared = toEditedFilter(removed, { type: 'cleared' });

    expect(added.conditions[1]).toEqual({
      type: 'group',
      match: 'any',
      conditions: [
        { type: 'condition', property: 'steps', operator: 'greaterThan', value: 2 },
        { type: 'condition', property: 'title', operator: 'contains', value: '' },
      ],
    });
    expect(toConditionCount(added)).toBe(3);
    expect(removed.conditions).toEqual([
      { type: 'condition', property: 'repeat', operator: 'is', value: true },
    ]);
    expect(cleared).toEqual({ type: 'group', match: 'all', conditions: [] });
  });

  it('keeps a Repeats condition unchanged when asked for Is empty, which Repeats does not offer', () => {
    const filter: TaskViewGroup = {
      type: 'group',
      match: 'all',
      conditions: [{ type: 'condition', property: 'repeat', operator: 'is', value: true }],
    };

    const edited = toEditedFilter(filter, {
      type: 'conditionChanged',
      place: { groupPath: [], index: 0 },
      change: { type: 'operator', operator: 'isEmpty' },
    });

    expect(edited).toEqual(filter);
  });
});
