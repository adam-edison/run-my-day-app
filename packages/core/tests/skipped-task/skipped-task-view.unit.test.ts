import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toSkippedTaskMap } from '../../src/skipped-task/skipped-task';
import type { Task } from '../../src/task/task';
import { toTaskViewTasks } from '../../src/task-view/task-view-tasks.helpers';
import { complete, toCleanKitchen, undoOf } from '../_fixtures/task/task-completion';
import { toFilter } from '../_fixtures/routine/routine-views';
import { toSkippedLines } from '../_fixtures/skipped-task/skipped-list';
import { toNewYorkContext, toTitles, toViewTask } from '../_fixtures/task-view/view-tasks';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-28T15:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a skipped task in the built-in Skipped view', () => {
  it.each<{ change: string; fields: Partial<Task> }>([
    { change: 'you change nothing', fields: {} },
    { change: 'you finish another of its steps by hand', fields: { status: 'started' } },
    {
      change: 'its date moves',
      fields: { due: { date: '2026-12-30', time: null, isOptional: false } },
    },
    {
      change: 'you completed it before the skip',
      fields: { lastCompletedAt: '2026-12-27T14:00:00.000Z' },
    },
  ])('stays when $change', ({ fields }) => {
    const plants = toViewTask({ title: 'Water plants', ...fields });
    const skippedAt = '2026-12-28T12:00:00.000Z';

    const lines = toSkippedLines([plants], [{ taskId: plants.id, reason: 'skipped', skippedAt }]);

    expect(lines).toEqual(['Water plants: Skipped by you']);
  });

  it.each<{ change: string; fields: Partial<Task> }>([
    { change: 'complete it', fields: { status: 'done' } },
    { change: 'cancel it', fields: { status: 'canceled' } },
    { change: 'archive it', fields: { status: 'archived' } },
    {
      change: 'complete it and it repeats',
      fields: {
        lastCompletedAt: '2026-12-28T14:00:00.000Z',
        due: { date: '2026-12-29', time: null, isOptional: false },
      },
    },
  ])('leaves when you $change', ({ fields }) => {
    const plants = toViewTask({ title: 'Water plants', ...fields });
    const skippedAt = '2026-12-28T12:00:00.000Z';

    const lines = toSkippedLines([plants], [{ taskId: plants.id, reason: 'skipped', skippedAt }]);

    expect(lines).toEqual([]);
  });

  it('leaves when you complete it, and comes back when you undo that', () => {
    const kitchen = toCleanKitchen();
    const skippedAt = '2026-12-17T07:00:00.000Z';
    const skips = [{ taskId: kitchen.id, reason: 'skipped' as const, skippedAt }];

    const completed = complete(kitchen);
    const undo = undoOf(completed);

    expect(toSkippedLines([completed.task], skips)).toEqual([]);
    expect(undo).toMatchObject({ type: 'undone', task: { status: 'ready' } });
    const undone = undo.type === 'undone' ? [undo.task] : [];
    expect(toSkippedLines(undone, skips)).toEqual(['Clean kitchen: Skipped by you']);
  });

  it('comes above a task that you skipped earlier, without the tasks that you did not skip', () => {
    const plants = toViewTask({ title: 'Water plants' });
    const machine = toViewTask({ title: 'Clean the coffee machine' });
    const dishes = toViewTask({ title: 'Dishes' });

    const lines = toSkippedLines(
      [plants, dishes, machine],
      [
        { taskId: plants.id, reason: 'skipped', skippedAt: '2026-12-28T12:00:00.000Z' },
        { taskId: machine.id, reason: 'blockEnded', skippedAt: '2026-12-28T12:10:00.000Z' },
      ]
    );

    expect(lines).toEqual([
      'Clean the coffee machine: The block ended',
      'Water plants: Skipped by you',
    ]);
  });
});

describe('the "Skipped" field of a view', () => {
  it('is the day of the skip, and a skip at 3:00 counts to the day before', () => {
    const plants = toViewTask({ title: 'Water plants' });
    const machine = toViewTask({ title: 'Clean the coffee machine' });
    const dishes = toViewTask({ title: 'Dishes' });
    const context = {
      ...toNewYorkContext('2026-12-28T15:00:00.000Z'),
      skippedTasks: toSkippedTaskMap([
        { taskId: plants.id, reason: 'skipped', skippedAt: '2026-12-28T08:00:00.000Z' },
        { taskId: machine.id, reason: 'viewTimeUp', skippedAt: '2026-12-28T09:00:00.000Z' },
      ]),
    };
    const conditions = [
      { operator: 'is' as const, value: '2026-12-28' },
      { operator: 'isBefore' as const, value: '2026-12-28' },
      { operator: 'isEmpty' as const },
    ];

    const titles = conditions.map(condition => {
      const filter = toFilter({ property: 'skippedAt', ...condition });
      const tasks = toTaskViewTasks({ filter, sorts: [] }, [plants, machine, dishes], context);
      return toTitles(tasks);
    });

    expect(titles).toEqual([['Clean the coffee machine'], ['Water plants'], ['Dishes']]);
  });
});
