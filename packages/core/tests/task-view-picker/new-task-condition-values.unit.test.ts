import { describe, expect, it } from 'vitest';

import { toNewTaskValues } from '../../src/task-view-picker/new-task-values.helpers';
import type { TaskViewCondition } from '../../src/task-view/task-view.domain';
import { toAllFilter } from '../_fixtures/task-view/view-filters';

const defaults = {
  status: 'inbox' as const,
  priority: 'none' as const,
  categoryId: null,
  tagIds: [],
  due: { date: '', time: '', isOptional: false },
  repeat: null,
};

const today = '2026-12-16';

describe('the status a new task takes from each status condition', () => {
  it.each<[string, Omit<TaskViewCondition, 'type'>[], string]>([
    ['is Ready', [{ property: 'status', operator: 'is', value: 'ready' }], 'ready'],
    ['is not Inbox', [{ property: 'status', operator: 'isNot', value: 'inbox' }], 'ready'],
    ['is not Ready', [{ property: 'status', operator: 'isNot', value: 'ready' }], 'inbox'],
    [
      'is any of (Started, Ready)',
      [{ property: 'status', operator: 'isAnyOf', value: ['started', 'ready'] }],
      'started',
    ],
    [
      'is any of (Done, Ready)',
      [{ property: 'status', operator: 'isAnyOf', value: ['done', 'ready'] }],
      'ready',
    ],
    [
      'is none of (Inbox, Ready)',
      [{ property: 'status', operator: 'isNoneOf', value: ['inbox', 'ready'] }],
      'started',
    ],
    [
      'is none of (Inbox, Ready, Started)',
      [{ property: 'status', operator: 'isNoneOf', value: ['inbox', 'ready', 'started'] }],
      'inbox',
    ],
    ['is Done', [{ property: 'status', operator: 'is', value: 'done' }], 'inbox'],
    ['is empty', [{ property: 'status', operator: 'isEmpty' }], 'inbox'],
    ['is not empty', [{ property: 'status', operator: 'isNotEmpty' }], 'inbox'],
    [
      'is not Inbox and is Started',
      [
        { property: 'status', operator: 'isNot', value: 'inbox' },
        { property: 'status', operator: 'is', value: 'started' },
      ],
      'started',
    ],
    [
      'is Ready and is Started',
      [
        { property: 'status', operator: 'is', value: 'ready' },
        { property: 'status', operator: 'is', value: 'started' },
      ],
      'inbox',
    ],
  ])('for "status %s" with %j takes "%s"', (_name, conditions, expected) => {
    const values = toNewTaskValues({
      filter: toAllFilter(...conditions),
      defaults,
      labels: [],
      today,
    });

    expect(values.status).toBe(expected);
  });
});

describe('the priority a new task takes from each priority condition', () => {
  it.each<[string, Omit<TaskViewCondition, 'type'>[], string]>([
    ['is High', [{ property: 'priority', operator: 'is', value: 'high' }], 'high'],
    ['is not No priority', [{ property: 'priority', operator: 'isNot', value: 'none' }], 'low'],
    [
      'is any of (Urgent, Low)',
      [{ property: 'priority', operator: 'isAnyOf', value: ['urgent', 'low'] }],
      'urgent',
    ],
    [
      'is none of (No priority, Low)',
      [{ property: 'priority', operator: 'isNoneOf', value: ['none', 'low'] }],
      'medium',
    ],
    ['is not empty', [{ property: 'priority', operator: 'isNotEmpty' }], 'none'],
    ['is empty', [{ property: 'priority', operator: 'isEmpty' }], 'none'],
  ])('for "priority %s" with %j takes "%s"', (_name, conditions, expected) => {
    const values = toNewTaskValues({
      filter: toAllFilter(...conditions),
      defaults,
      labels: [],
      today,
    });

    expect(values.priority).toBe(expected);
  });
});

describe('the due date a new task takes from each due condition, with today December 16', () => {
  it.each<[string, Omit<TaskViewCondition, 'type'>[], string]>([
    ['is December 24', [{ property: 'due', operator: 'is', value: '2026-12-24' }], '2026-12-24'],
    [
      'is 2 days from today',
      [{ property: 'due', operator: 'is', value: { daysFromToday: 2 } }],
      '2026-12-18',
    ],
    ['is empty', [{ property: 'due', operator: 'isEmpty' }], ''],
    ['is not empty', [{ property: 'due', operator: 'isNotEmpty' }], '2026-12-16'],
    [
      'before Friday, December 18',
      [{ property: 'due', operator: 'isBefore', value: '2026-12-18' }],
      '2026-12-16',
    ],
    [
      'before Monday, December 14',
      [{ property: 'due', operator: 'isBefore', value: '2026-12-14' }],
      '2026-12-13',
    ],
    [
      'on or before Monday, December 14',
      [{ property: 'due', operator: 'isOnOrBefore', value: '2026-12-14' }],
      '2026-12-14',
    ],
    [
      'on or before Friday, December 18',
      [{ property: 'due', operator: 'isOnOrBefore', value: '2026-12-18' }],
      '2026-12-16',
    ],
    [
      'after Friday, December 18',
      [{ property: 'due', operator: 'isAfter', value: '2026-12-18' }],
      '2026-12-19',
    ],
    [
      'after Monday, December 14',
      [{ property: 'due', operator: 'isAfter', value: '2026-12-14' }],
      '2026-12-16',
    ],
    [
      'on or after Friday, December 18',
      [{ property: 'due', operator: 'isOnOrAfter', value: '2026-12-18' }],
      '2026-12-18',
    ],
    [
      'after December 18 and before December 19',
      [
        { property: 'due', operator: 'isAfter', value: '2026-12-18' },
        { property: 'due', operator: 'isBefore', value: '2026-12-19' },
      ],
      '',
    ],
    [
      'after December 18 and before December 21',
      [
        { property: 'due', operator: 'isAfter', value: '2026-12-18' },
        { property: 'due', operator: 'isBefore', value: '2026-12-21' },
      ],
      '2026-12-19',
    ],
  ])('for "due %s" with %j takes "%s"', (_name, conditions, expected) => {
    const values = toNewTaskValues({
      filter: toAllFilter(...conditions),
      defaults,
      labels: [],
      today,
    });

    expect(values.due).toEqual({ date: expected, time: '', isOptional: false });
  });
});

describe('fields a new task cannot set', () => {
  it('keeps every default for "estimate greater than 30 min", "title contains milk", and "created is today"', () => {
    const filter = toAllFilter(
      { property: 'estimate', operator: 'greaterThan', value: 1800 },
      { property: 'title', operator: 'contains', value: 'milk' },
      { property: 'createdAt', operator: 'is', value: { daysFromToday: 0 } }
    );

    expect(toNewTaskValues({ filter, defaults, labels: [], today })).toEqual(defaults);
  });
});
