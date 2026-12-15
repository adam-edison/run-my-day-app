import { describe, expect, it } from 'vitest';

import { toTaskViewTasks } from '../../src/task-view/task-view-tasks.helpers';
import { toNewYorkContext, toTitles, toViewTask } from '../_fixtures/task-view/view-tasks';

describe('Inbox tasks in a task view', () => {
  it('shows every task but the Inbox task "Call the dentist" for a filter with no conditions', () => {
    const tasks = [
      toViewTask({ title: 'Prep slides', status: 'ready' }),
      toViewTask({ title: 'Call the dentist', status: 'inbox' }),
      toViewTask({ title: 'Old report', status: 'done' }),
    ];

    const shown = toTaskViewTasks(
      { filter: { type: 'group', match: 'all', conditions: [] }, sorts: [] },
      tasks,
      toNewYorkContext('2026-12-15T15:00:00.000Z')
    );

    expect(toTitles(shown)).toEqual(['Prep slides', 'Old report']);
  });

  it('shows "Call the dentist" when a status condition names Inbox', () => {
    const tasks = [
      toViewTask({ title: 'Prep slides', status: 'ready' }),
      toViewTask({ title: 'Call the dentist', status: 'inbox' }),
    ];
    const filter = {
      type: 'group' as const,
      match: 'all' as const,
      conditions: [
        {
          type: 'condition' as const,
          property: 'status' as const,
          operator: 'isAnyOf' as const,
          value: ['inbox', 'ready'],
        },
      ],
    };

    const shown = toTaskViewTasks(
      { filter, sorts: [] },
      tasks,
      toNewYorkContext('2026-12-15T15:00:00.000Z')
    );

    expect(toTitles(shown)).toEqual(['Prep slides', 'Call the dentist']);
  });

  it('hides the Inbox task "Call the dentist" even when an ID condition names it', () => {
    const callDentist = toViewTask({ title: 'Call the dentist', status: 'inbox' });
    const filter = {
      type: 'group' as const,
      match: 'all' as const,
      conditions: [
        {
          type: 'condition' as const,
          property: 'id' as const,
          operator: 'isAnyOf' as const,
          value: [callDentist.id],
        },
      ],
    };

    const shown = toTaskViewTasks(
      { filter, sorts: [] },
      [callDentist],
      toNewYorkContext('2026-12-15T15:00:00.000Z')
    );

    expect(shown).toEqual([]);
  });

  it('shows Inbox tasks when a nested group names the Inbox status', () => {
    const tasks = [
      toViewTask({ title: 'Call the dentist', status: 'inbox' }),
      toViewTask({ title: 'Prep slides', status: 'ready' }),
    ];
    const filter = {
      type: 'group' as const,
      match: 'any' as const,
      conditions: [
        {
          type: 'group' as const,
          match: 'all' as const,
          conditions: [
            {
              type: 'condition' as const,
              property: 'status' as const,
              operator: 'is' as const,
              value: 'inbox',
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

    expect(toTitles(shown)).toEqual(['Call the dentist']);
  });

  it('keeps the Inbox task "Call bank" hidden when the only Inbox condition is "status is none of (Inbox)"', () => {
    const tasks = [
      toViewTask({ title: 'Call bank', status: 'inbox' }),
      toViewTask({ title: 'Pay bank fee', status: 'ready' }),
    ];
    const filter = {
      type: 'group' as const,
      match: 'any' as const,
      conditions: [
        {
          type: 'condition' as const,
          property: 'status' as const,
          operator: 'isNoneOf' as const,
          value: ['inbox'],
        },
        {
          type: 'condition' as const,
          property: 'title' as const,
          operator: 'contains' as const,
          value: 'bank',
        },
      ],
    };

    const shown = toTaskViewTasks(
      { filter, sorts: [] },
      tasks,
      toNewYorkContext('2026-12-15T15:00:00.000Z')
    );

    expect(toTitles(shown)).toEqual(['Pay bank fee']);
  });
});
