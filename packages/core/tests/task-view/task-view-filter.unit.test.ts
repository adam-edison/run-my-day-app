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

  it('needs every condition of an all group and one condition of an any group', () => {
    const tasks = [
      toViewTask({ title: 'Pay rent', status: 'ready', due: { date: '2026-12-14', time: null } }),
      toViewTask({ title: 'Book flight', status: 'started', due: null }),
      toViewTask({ title: 'Fix sink', status: 'backlog', due: { date: '2026-12-10', time: null } }),
    ];
    const filter = {
      type: 'group' as const,
      match: 'all' as const,
      conditions: [
        {
          type: 'condition' as const,
          property: 'status' as const,
          operator: 'isNoneOf' as const,
          value: ['backlog'],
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
