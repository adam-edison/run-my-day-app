import { describe, expect, it } from 'vitest';

import { toPickedTasks } from '../../src/task-view-picker/picked-tasks.helpers';
import { inboxTaskView } from '../../src/task-view-picker/built-in-task-views.domain';
import { toTitles, toViewTask } from '../_fixtures/task-view/view-tasks';

const pickedInput = {
  search: '',
  routineTaskIds: [],
  labels: [],
  dayAndTimeHistory: [],
  deviceTimeZone: 'America/New_York',
  now: '2026-12-16T15:00:00.000Z',
};

describe('the built-in Inbox view', () => {
  it('shows "Prep slides" and "Call the dentist" for All tasks, and only "Call the dentist" for the Inbox view', () => {
    const tasks = [
      toViewTask({ title: 'Prep slides', status: 'ready' }),
      toViewTask({ title: 'Call the dentist', status: 'inbox' }),
    ];

    const allTasks = toPickedTasks({ ...pickedInput, tasks, view: null });
    const inbox = toPickedTasks({ ...pickedInput, tasks, view: inboxTaskView });

    expect(toTitles(allTasks)).toEqual(['Prep slides', 'Call the dentist']);
    expect(toTitles(inbox)).toEqual(['Call the dentist']);
  });

  it('shows the Inbox task "Call the dentist" for a filter with no conditions', () => {
    const tasks = [
      toViewTask({ title: 'Prep slides', status: 'ready' }),
      toViewTask({ title: 'Call the dentist', status: 'inbox' }),
    ];
    const filter = { type: 'group' as const, match: 'all' as const, conditions: [] };

    const picked = toPickedTasks({ ...pickedInput, tasks, view: { filter, sorts: [] } });

    expect(toTitles(picked)).toEqual(['Prep slides', 'Call the dentist']);
  });

  it('shows the Inbox task "Call the dentist" when an ID condition names it', () => {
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

    const picked = toPickedTasks({
      ...pickedInput,
      tasks: [callDentist],
      view: { filter, sorts: [] },
    });

    expect(toTitles(picked)).toEqual(['Call the dentist']);
  });

  it('leaves "Call the dentist" out of the Inbox view after its status is set to Ready', () => {
    const callDentist = toViewTask({ title: 'Call the dentist', status: 'inbox' });
    const before = toPickedTasks({ ...pickedInput, tasks: [callDentist], view: inboxTaskView });

    const ready = { ...callDentist, status: 'ready' as const };
    const after = toPickedTasks({ ...pickedInput, tasks: [ready], view: inboxTaskView });

    expect(toTitles(before)).toEqual(['Call the dentist']);
    expect(after).toEqual([]);
  });
});
