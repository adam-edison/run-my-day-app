import { describe, expect, it } from 'vitest';

import {
  hasUnfinishedCondition,
  toFinishedFilter,
} from '../../src/task-view-builder/finished-filter.helpers';
import type { TaskViewGroup } from '../../src/task-view/task-view.domain';

describe('unfinished filter conditions', () => {
  it('skips empty text, an empty list, and a Status with no value, and drops a group left empty', () => {
    const filter: TaskViewGroup = {
      type: 'group',
      match: 'any',
      conditions: [
        { type: 'condition', property: 'title', operator: 'contains', value: '' },
        { type: 'condition', property: 'status', operator: 'is' },
        { type: 'condition', property: 'title', operator: 'isEmpty' },
        {
          type: 'group',
          match: 'all',
          conditions: [{ type: 'condition', property: 'priority', operator: 'isAnyOf', value: [] }],
        },
      ],
    };

    expect(hasUnfinishedCondition(filter)).toBe(true);
    expect(toFinishedFilter(filter)).toEqual({
      type: 'group',
      match: 'any',
      conditions: [{ type: 'condition', property: 'title', operator: 'isEmpty' }],
    });
  });

  it('finds no unfinished condition in Steps more than 0', () => {
    const filter: TaskViewGroup = {
      type: 'group',
      match: 'all',
      conditions: [{ type: 'condition', property: 'steps', operator: 'greaterThan', value: 0 }],
    };

    expect(hasUnfinishedCondition(filter)).toBe(false);
  });

  it('skips Due is a half-typed date, and keeps Due is 2026-12-18', () => {
    const filter: TaskViewGroup = {
      type: 'group',
      match: 'all',
      conditions: [
        { type: 'condition', property: 'due', operator: 'is', value: '2026-1' },
        { type: 'condition', property: 'due', operator: 'is', value: '2026-12-18' },
      ],
    };

    expect(toFinishedFilter(filter).conditions).toEqual([
      { type: 'condition', property: 'due', operator: 'is', value: '2026-12-18' },
    ]);
  });
});
