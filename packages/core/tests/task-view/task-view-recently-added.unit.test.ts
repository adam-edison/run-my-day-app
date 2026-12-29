import { describe, expect, it } from 'vitest';

import { toTaskViewTasks } from '../../src/task-view/task-view-tasks.helpers';
import { recentlyAddedTaskView } from '../../src/task-view-picker/built-in-task-views.domain';
import { toNewYorkContext, toTitles, toViewTask } from '../_fixtures/task-view/view-tasks';

describe('the built-in Recently Added view', () => {
  it('shows "Call the dentist", quick captured during the Housework block, as a Ready task', () => {
    const tasks = [
      toViewTask({ title: 'Prep slides', createdAt: '2026-12-01T15:00:00.000Z' }),
      toViewTask({
        title: 'Call the dentist',
        status: 'ready',
        createdAt: '2026-12-21T15:15:00.000Z',
      }),
    ];

    const shown = toTaskViewTasks(
      recentlyAddedTaskView,
      tasks,
      toNewYorkContext('2026-12-21T15:15:00.000Z')
    );

    expect(shown.map(task => [task.title, task.status])).toEqual([['Call the dentist', 'ready']]);
  });

  it('shows "Call the dentist" on Monday at 10:15, and "Buy milk" above it at 11:00', () => {
    const dentist = toViewTask({
      title: 'Call the dentist',
      createdAt: '2026-12-21T15:15:00.000Z',
    });
    const milk = toViewTask({ title: 'Buy milk', createdAt: '2026-12-21T16:00:00.000Z' });

    const first = toTaskViewTasks(
      recentlyAddedTaskView,
      [dentist],
      toNewYorkContext('2026-12-21T15:15:00.000Z')
    );
    const second = toTaskViewTasks(
      recentlyAddedTaskView,
      [dentist, milk],
      toNewYorkContext('2026-12-21T16:00:00.000Z')
    );

    expect(toTitles(first)).toEqual(['Call the dentist']);
    expect(toTitles(second)).toEqual(['Buy milk', 'Call the dentist']);
  });

  it.each<[string, string, string[]]>([
    ['the day they were added', '2026-12-21T23:00:00.000Z', ['Buy milk', 'Call the dentist']],
    ['the seventh day, Sunday', '2026-12-27T17:00:00.000Z', ['Buy milk', 'Call the dentist']],
    ['Monday at 3:00, still Sunday', '2026-12-28T08:00:00.000Z', ['Buy milk', 'Call the dentist']],
    ['Monday at 4:00, when Monday starts', '2026-12-28T09:00:00.000Z', []],
  ])('on %s, at %s, shows %j with the newest first', (_name, now, expected) => {
    const tasks = [
      toViewTask({ title: 'Call the dentist', createdAt: '2026-12-21T15:15:00.000Z' }),
      toViewTask({ title: 'Buy milk', status: 'done', createdAt: '2026-12-21T16:00:00.000Z' }),
    ];

    const shown = toTaskViewTasks(recentlyAddedTaskView, tasks, toNewYorkContext(now));

    expect(toTitles(shown)).toEqual(expected);
  });

  it('shows Done and Canceled tasks, and hides an Archived task', () => {
    const createdAt = '2026-12-21T15:15:00.000Z';
    const tasks = [
      toViewTask({ title: 'Buy milk', status: 'done', createdAt }),
      toViewTask({ title: 'Book flight', status: 'canceled', createdAt }),
      toViewTask({ title: 'Old report', status: 'archived', createdAt }),
    ];

    const shown = toTaskViewTasks(
      recentlyAddedTaskView,
      tasks,
      toNewYorkContext('2026-12-22T15:00:00.000Z')
    );

    expect(toTitles(shown)).toEqual(['Buy milk', 'Book flight']);
  });
});
