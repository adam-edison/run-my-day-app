import { describe, expect, it } from 'vitest';

import { toTaskViewTasks } from '../../src/task-view/task-view-tasks.helpers';
import { toNewYorkContext, toTitles, toViewTask } from '../_fixtures/task-view/view-tasks';

describe('task view repeat property', () => {
  it('matches recurring tasks with "repeat is true"', () => {
    const tasks = [
      toViewTask({
        title: 'Water plants',
        due: { date: '2026-12-14', time: null, isOptional: false },
        repeat: { type: 'completionDate', interval: 2, unit: 'days', ends: { type: 'never' } },
      }),
      toViewTask({ title: 'Fix sink' }),
    ];
    const condition = {
      type: 'condition' as const,
      property: 'repeat' as const,
      operator: 'is' as const,
      value: true,
    };

    const shown = toTaskViewTasks(
      { filter: { type: 'group', match: 'all', conditions: [condition] }, sorts: [] },
      tasks,
      toNewYorkContext('2026-12-15T15:00:00.000Z')
    );

    expect(toTitles(shown)).toEqual(['Water plants']);
  });
});
