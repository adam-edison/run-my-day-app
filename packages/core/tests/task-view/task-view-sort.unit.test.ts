import { describe, expect, it } from 'vitest';

import { toTaskViewTasks } from '../../src/task-view/task-view-tasks.helpers';
import { toNewYorkContext, toTitles, toViewTask } from '../_fixtures/task-view/view-tasks';

describe('task view sort', () => {
  it('sorts by status in its fixed order, then by title within each status', () => {
    const tasks = [
      toViewTask({ title: 'Pay rent', status: 'ready' }),
      toViewTask({ title: 'Book flight', status: 'started' }),
      toViewTask({ title: 'call bank', status: 'ready' }),
      toViewTask({ title: 'Fix sink', status: 'backlog' }),
    ];
    const sorts = [
      { property: 'status' as const, direction: 'ascending' as const },
      { property: 'title' as const, direction: 'ascending' as const },
    ];

    const shown = toTaskViewTasks(
      { filter: { type: 'group', match: 'all', conditions: [] }, sorts },
      tasks,
      toNewYorkContext('2026-12-15T15:00:00.000Z')
    );

    expect(toTitles(shown)).toEqual(['Fix sink', 'call bank', 'Pay rent', 'Book flight']);
  });

  it('puts a due time before a due date without a time, and no due date last in both directions', () => {
    const tasks = [
      toViewTask({ title: 'Fix sink', due: null }),
      toViewTask({ title: 'Pay rent', due: { date: '2026-12-18', time: null, isOptional: false } }),
      toViewTask({
        title: 'Submit form',
        due: { date: '2026-12-18', time: '17:00', isOptional: false },
      }),
      toViewTask({
        title: 'Book flight',
        due: { date: '2026-12-16', time: null, isOptional: false },
      }),
    ];
    const context = toNewYorkContext('2026-12-15T15:00:00.000Z');
    const filter = { type: 'group' as const, match: 'all' as const, conditions: [] };

    const ascending = toTaskViewTasks(
      { filter, sorts: [{ property: 'due', direction: 'ascending' }] },
      tasks,
      context
    );
    const descending = toTaskViewTasks(
      { filter, sorts: [{ property: 'due', direction: 'descending' }] },
      tasks,
      context
    );

    expect(toTitles(ascending)).toEqual(['Book flight', 'Submit form', 'Pay rent', 'Fix sink']);
    expect(toTitles(descending)).toEqual(['Pay rent', 'Submit form', 'Book flight', 'Fix sink']);
  });

  it('breaks a tie by the date created, oldest first', () => {
    const tasks = [
      toViewTask({ title: 'Newer', status: 'ready', createdAt: '2026-12-12T15:00:00.000Z' }),
      toViewTask({ title: 'Older', status: 'ready', createdAt: '2026-12-02T15:00:00.000Z' }),
    ];

    const shown = toTaskViewTasks(
      {
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [{ property: 'status', direction: 'descending' }],
      },
      tasks,
      toNewYorkContext('2026-12-15T15:00:00.000Z')
    );

    expect(toTitles(shown)).toEqual(['Older', 'Newer']);
  });

  it('keeps the date created order when the view has no sort', () => {
    const tasks = [
      toViewTask({ title: 'Newer', createdAt: '2026-12-12T15:00:00.000Z' }),
      toViewTask({ title: 'Older', createdAt: '2026-12-02T15:00:00.000Z' }),
    ];

    const shown = toTaskViewTasks(
      { filter: { type: 'group', match: 'all', conditions: [] }, sorts: [] },
      tasks,
      toNewYorkContext('2026-12-15T15:00:00.000Z')
    );

    expect(toTitles(shown)).toEqual(['Older', 'Newer']);
  });
});
