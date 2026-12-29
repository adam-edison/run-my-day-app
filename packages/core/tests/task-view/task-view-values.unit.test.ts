import { describe, expect, it } from 'vitest';

import { toTaskViewValues } from '../../src/task-view/task-view-values.helpers';
import { toNewYorkContext, toViewTask } from '../_fixtures/task-view/view-tasks';

describe('filter and sort values of a task', () => {
  it('gives the value that a filter compares and the value that a sort compares for each field', () => {
    const task = toViewTask({
      title: 'Submit FORM',
      status: 'started',
      priority: 'high',
      createdAt: '2026-12-10T08:30:00.000Z',
      categoryId: 'a1b2c3d4-0000-4000-8000-000000000001',
      tagIds: ['a1b2c3d4-0000-4000-8000-000000000003'],
      due: { date: '2026-12-18', time: '02:00', isOptional: false },
    });
    const { history, now } = toNewYorkContext('2026-12-15T15:00:00.000Z');

    const values = toTaskViewValues(task, { history, now, today: '2026-12-15' });

    expect(values.filterValues).toEqual({
      title: 'submit form',
      status: 'started',
      priority: 'high',
      category: '["a1b2c3d4-0000-4000-8000-000000000001"]',
      tags: '["a1b2c3d4-0000-4000-8000-000000000003"]',
      due: '2026-12-17',
      repeat: false,
      estimate: 300,
      steps: 1,
      createdAt: '2026-12-09',
    });
    expect(values.sortValues).toEqual({
      title: 'Submit FORM',
      status: 1,
      priority: 3,
      category: 'a1b2c3d4-0000-4000-8000-000000000001',
      tags: 'a1b2c3d4-0000-4000-8000-000000000003',
      due: '2026-12-18T02:00',
      repeat: false,
      estimate: 300,
      steps: 1,
      createdAt: '2026-12-10T08:30:00.000Z',
    });
  });

  it('gives the title and every step title as lowercase search text', () => {
    const [step] = toViewTask({ title: 'Dishes' }).steps;
    const task = toViewTask({ title: 'Clean KITCHEN', steps: step === undefined ? [] : [step] });
    const { history, now } = toNewYorkContext('2026-12-15T15:00:00.000Z');

    const values = toTaskViewValues(task, { history, now, today: '2026-12-15' });

    expect(values.searchText).toBe('clean kitchen\ndishes');
  });

  it('marks the values stale after the due date only for an optional task that is not locked', () => {
    const due = { date: '2026-12-15', time: null, isOptional: true };
    const { history, now } = toNewYorkContext('2026-12-15T15:00:00.000Z');
    const tasks = [
      toViewTask({ title: 'Vitamins', due }),
      toViewTask({ title: 'Stretch', due, status: 'done' }),
      toViewTask({ title: 'Pay rent', due: { ...due, isOptional: false } }),
      toViewTask({ title: 'Buy milk', due: null }),
    ];

    const values = tasks.map(task => toTaskViewValues(task, { history, now, today: '2026-12-15' }));

    expect(values.map(value => value.staleAfter)).toEqual(['2026-12-15', null, null, null]);
  });
});
