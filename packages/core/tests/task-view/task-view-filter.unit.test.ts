import { describe, expect, it } from 'vitest';

import { toTaskViewTasks } from '../../src/task-view/task-view-tasks.helpers';
import { toNewYorkContext, toTitles, toViewTask } from '../_fixtures/task-view/view-tasks';

describe('task view filter', () => {
  it('shows each title with "writing" and also "Prep slides" for any of (title, ID in a list)', () => {
    const draft = toViewTask({ title: 'Draft writing plan' });
    const prepSlides = toViewTask({ title: 'Prep slides' });
    const callBank = toViewTask({ title: 'Call bank' });
    const filter = {
      type: 'group' as const,
      match: 'any' as const,
      conditions: [
        {
          type: 'condition' as const,
          property: 'title' as const,
          operator: 'contains' as const,
          value: 'writing',
        },
        {
          type: 'condition' as const,
          property: 'id' as const,
          operator: 'isAnyOf' as const,
          value: [prepSlides.id],
        },
      ],
    };

    const shown = toTaskViewTasks(
      { filter, sorts: [] },
      [draft, prepSlides, callBank],
      toNewYorkContext('2026-12-15T15:00:00.000Z')
    );

    expect(toTitles(shown)).toEqual(['Draft writing plan', 'Prep slides']);
  });

  it('needs every condition of an all group and one condition of an any group', () => {
    const tasks = [
      toViewTask({
        title: 'Pay rent',
        status: 'ready',
        due: { date: '2026-12-14', time: null, isOptional: false },
      }),
      toViewTask({ title: 'Book flight', status: 'started', due: null }),
      toViewTask({
        title: 'Fix sink',
        status: 'canceled',
        due: { date: '2026-12-10', time: null, isOptional: false },
      }),
    ];
    const filter = {
      type: 'group' as const,
      match: 'all' as const,
      conditions: [
        {
          type: 'condition' as const,
          property: 'status' as const,
          operator: 'isNoneOf' as const,
          value: ['canceled'],
        },
        {
          type: 'group' as const,
          match: 'any' as const,
          conditions: [
            {
              type: 'condition' as const,
              property: 'due' as const,
              operator: 'isBefore' as const,
              value: { daysFromToday: 0 },
            },
            {
              type: 'condition' as const,
              property: 'status' as const,
              operator: 'is' as const,
              value: 'started',
            },
          ],
        },
      ],
    };

    const shown = toTaskViewTasks(
      { filter, sorts: [] },
      tasks,
      toNewYorkContext('2026-12-15T15:00:00.000Z')
    );

    expect(toTitles(shown)).toEqual(['Pay rent', 'Book flight']);
  });

  it('matches an empty nested group as every task', () => {
    const tasks = [toViewTask({ title: 'Pay rent' }), toViewTask({ title: 'Fix sink' })];
    const filter = {
      type: 'group' as const,
      match: 'any' as const,
      conditions: [{ type: 'group' as const, match: 'any' as const, conditions: [] }],
    };

    const shown = toTaskViewTasks(
      { filter, sorts: [] },
      tasks,
      toNewYorkContext('2026-12-15T15:00:00.000Z')
    );

    expect(toTitles(shown)).toEqual(['Pay rent', 'Fix sink']);
  });
});
