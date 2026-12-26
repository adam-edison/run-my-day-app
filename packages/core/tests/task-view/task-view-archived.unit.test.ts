import { describe, expect, it } from 'vitest';

import { toTaskViewTasks } from '../../src/task-view/task-view-tasks.helpers';
import { toPickedTasks, toTaskViewChoices } from '../../src/task-view-picker/picked-tasks.helpers';
import { archivedTaskView } from '../../src/task-view-picker/built-in-task-views.domain';
import {
  toNewYorkContext,
  toNewYorkPickedInput,
  toTitles,
  toViewTask,
} from '../_fixtures/task-view/view-tasks';

describe('archived tasks in All tasks, the Archived view, and other views', () => {
  it('shows "Prep slides" in All tasks and in a view with no conditions, and "Old report" only in the Archived view', () => {
    const now = '2026-12-16T15:00:00.000Z';
    const tasks = [
      toViewTask({ title: 'Prep slides', status: 'ready' }),
      toViewTask({ title: 'Old report', status: 'archived' }),
    ];
    const noConditions = {
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [],
    };

    const allTasks = toPickedTasks(toNewYorkPickedInput(tasks, null, now));
    const noConditionTasks = toPickedTasks(toNewYorkPickedInput(tasks, noConditions, now));
    const archivedTasks = toPickedTasks(toNewYorkPickedInput(tasks, archivedTaskView, now));
    const choices = toTaskViewChoices([archivedTaskView], toNewYorkPickedInput(tasks, null, now));

    expect(toTitles(allTasks)).toEqual(['Prep slides']);
    expect(toTitles(noConditionTasks)).toEqual(['Prep slides']);
    expect(toTitles(archivedTasks)).toEqual(['Old report']);
    expect(choices).toEqual([{ id: 'archived', name: 'Archived', count: 1 }]);
  });

  it('shows "Old report" when a status condition names Archived, but not when an ID condition names it', () => {
    const prepSlides = toViewTask({ title: 'Prep slides', status: 'ready' });
    const oldReport = toViewTask({ title: 'Old report', status: 'archived' });
    const statusFilter = {
      type: 'group' as const,
      match: 'all' as const,
      conditions: [
        {
          type: 'condition' as const,
          property: 'status' as const,
          operator: 'isAnyOf' as const,
          value: ['ready', 'archived'],
        },
      ],
    };
    const idFilter = {
      type: 'group' as const,
      match: 'all' as const,
      conditions: [
        {
          type: 'condition' as const,
          property: 'id' as const,
          operator: 'isAnyOf' as const,
          value: [oldReport.id],
        },
      ],
    };
    const context = toNewYorkContext('2026-12-16T15:00:00.000Z');

    const byStatus = toTaskViewTasks(
      { filter: statusFilter, sorts: [] },
      [prepSlides, oldReport],
      context
    );
    const byId = toTaskViewTasks({ filter: idFilter, sorts: [] }, [prepSlides, oldReport], context);

    expect(toTitles(byStatus)).toEqual(['Prep slides', 'Old report']);
    expect(byId).toEqual([]);
  });

  it('shows "Old report" in All tasks again and not in the Archived view once it is set to Ready', () => {
    const now = '2026-12-16T15:00:00.000Z';
    const prepSlides = toViewTask({ title: 'Prep slides', status: 'ready' });
    const oldReport = toViewTask({ title: 'Old report', status: 'archived' });
    const restored = [prepSlides, { ...oldReport, status: 'ready' as const }];

    const allTasks = toPickedTasks(toNewYorkPickedInput(restored, null, now));
    const archivedTasks = toPickedTasks(toNewYorkPickedInput(restored, archivedTaskView, now));

    expect(toTitles(allTasks)).toEqual(['Prep slides', 'Old report']);
    expect(archivedTasks).toEqual([]);
  });
});
