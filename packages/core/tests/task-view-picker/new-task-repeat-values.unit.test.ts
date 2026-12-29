import { describe, expect, it } from 'vitest';

import { toNewTaskValues } from '../../src/task-view-picker/new-task-values.helpers';
import type { TaskViewCondition } from '../../src/task-view/task-view.domain';
import { toAllFilter } from '../_fixtures/task-view/view-filters';

const defaults = {
  status: 'ready' as const,
  priority: 'none' as const,
  categoryId: null,
  tagIds: [],
  due: { date: '', time: '', isOptional: false },
  repeat: null,
};

const today = '2026-12-16';

const daily = {
  type: 'dueDates',
  ifMissed: 'oweAll',
  rule: { frequency: 'daily', interval: 1, skipWeekends: false },
  ends: { type: 'never' },
};

describe('the repeat a new task takes from each repeat condition, with today December 16', () => {
  it.each<[string, Omit<TaskViewCondition, 'type'>[], object]>([
    [
      'repeat is checked',
      [{ property: 'repeat', operator: 'is', value: true }],
      { due: { date: '2026-12-16', time: '', isOptional: false }, repeat: daily },
    ],
    [
      'repeat is checked and due is December 24',
      [
        { property: 'repeat', operator: 'is', value: true },
        { property: 'due', operator: 'is', value: '2026-12-24' },
      ],
      { due: { date: '2026-12-24', time: '', isOptional: false }, repeat: daily },
    ],
    [
      'repeat is checked and due is empty',
      [
        { property: 'repeat', operator: 'is', value: true },
        { property: 'due', operator: 'isEmpty' },
      ],
      { due: { date: '', time: '', isOptional: false }, repeat: null },
    ],
    [
      'repeat is not checked',
      [{ property: 'repeat', operator: 'is', value: false }],
      { due: { date: '', time: '', isOptional: false }, repeat: null },
    ],
    [
      'repeat is checked and repeat is not checked',
      [
        { property: 'repeat', operator: 'is', value: true },
        { property: 'repeat', operator: 'is', value: false },
      ],
      { due: { date: '', time: '', isOptional: false }, repeat: null },
    ],
  ])('for "%s" with %j takes %j', (_name, conditions, expected) => {
    const values = toNewTaskValues({
      filter: toAllFilter(...conditions),
      defaults,
      labels: [],
      today,
    });

    expect({ due: values.due, repeat: values.repeat }).toEqual(expected);
  });
});
