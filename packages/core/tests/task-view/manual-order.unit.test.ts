import { describe, expect, it } from 'vitest';

import {
  isLastOrderDifferent,
  toLastOrder,
  toOrderAfterMove,
  toOrderWithJoinedTasks,
  toResetOrder,
} from '../../src/task-view/manual-order.helpers';
import { taskViewSortsSchema } from '../../src/task-view/task-view.domain';
import { toTaskViewTasks } from '../../src/task-view/task-view-tasks.helpers';
import { toNewYorkContext, toTitles, toViewTask } from '../_fixtures/task-view/view-tasks';

describe('manual order of a task view', () => {
  it('keeps the place of a task that leaves "Today" and comes back, and puts a joined task last', () => {
    const today = { date: '2026-12-15', time: null, isOptional: false };
    const tomorrow = { date: '2026-12-16', time: null, isOptional: false };
    const meditate = toViewTask({ title: 'Meditate', due: today });
    const stretch = toViewTask({ title: 'Stretch', due: today });
    const vitamins = toViewTask({ title: 'Vitamins', due: today });
    const payRent = toViewTask({ title: 'Pay rent', due: today });
    const filter = {
      type: 'group' as const,
      match: 'all' as const,
      conditions: [
        {
          type: 'condition' as const,
          property: 'due' as const,
          operator: 'isOnOrBefore' as const,
          value: { daysFromToday: 0 },
        },
      ],
    };
    const sorts = [{ property: 'manual' as const, direction: 'ascending' as const }];
    const shownIds = [meditate.id, stretch.id, vitamins.id];

    const dragged = toOrderAfterMove(shownIds, {
      shownTaskIds: shownIds,
      taskId: vitamins.id,
      toIndex: 0,
    });
    const joined = toOrderWithJoinedTasks(dragged, [payRent.id]);
    const afterDrag = toTaskViewTasks(
      { filter, sorts, manualOrder: dragged },
      [meditate, stretch, vitamins],
      toNewYorkContext('2026-12-15T15:00:00.000Z')
    );
    const afterCompletion = toTaskViewTasks(
      { filter, sorts, manualOrder: dragged },
      [{ ...meditate, due: tomorrow }, stretch, vitamins, payRent],
      toNewYorkContext('2026-12-15T15:00:00.000Z')
    );
    const nextDay = toTaskViewTasks(
      { filter, sorts, manualOrder: joined },
      [{ ...meditate, due: tomorrow }, stretch, vitamins, payRent],
      toNewYorkContext('2026-12-16T15:00:00.000Z')
    );

    expect(toTitles(afterDrag)).toEqual(['Vitamins', 'Meditate', 'Stretch']);
    expect(toTitles(afterCompletion)).toEqual(['Vitamins', 'Stretch', 'Pay rent']);
    expect(toTitles(nextDay)).toEqual(['Vitamins', 'Meditate', 'Stretch', 'Pay rent']);
  });

  it('puts "Pay rent" right below "Vitamins", above the hidden "Meditate"', () => {
    const order = toOrderAfterMove(['Vitamins', 'Meditate', 'Stretch', 'Pay rent'], {
      shownTaskIds: ['Vitamins', 'Stretch', 'Pay rent'],
      taskId: 'Pay rent',
      toIndex: 1,
    });

    expect(order).toEqual(['Vitamins', 'Pay rent', 'Meditate', 'Stretch']);
  });

  it('puts a task that is dragged to the top right above the first task on the screen', () => {
    const order = toOrderAfterMove(['Meditate', 'Vitamins', 'Stretch', 'Pay rent'], {
      shownTaskIds: ['Vitamins', 'Stretch', 'Pay rent'],
      taskId: 'Pay rent',
      toIndex: 0,
    });

    expect(order).toEqual(['Meditate', 'Pay rent', 'Vitamins', 'Stretch']);
  });

  it('leaves the order as it is when a task is dropped at its own place', () => {
    const order = toOrderAfterMove(['Vitamins', 'Meditate', 'Stretch'], {
      shownTaskIds: ['Vitamins', 'Stretch'],
      taskId: 'Stretch',
      toIndex: 1,
    });

    expect(order).toEqual(['Vitamins', 'Meditate', 'Stretch']);
  });

  it('places tasks that join at the same time in the order they were created in, oldest first', () => {
    const payRent = toViewTask({ title: 'Pay rent', createdAt: '2026-12-10T15:00:00.000Z' });
    const newer = toViewTask({ title: 'Newer', createdAt: '2026-12-12T15:00:00.000Z' });
    const older = toViewTask({ title: 'Older', createdAt: '2026-12-02T15:00:00.000Z' });

    const shown = toTaskViewTasks(
      {
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [{ property: 'manual', direction: 'ascending' }],
        manualOrder: [payRent.id],
      },
      [newer, older, payRent],
      toNewYorkContext('2026-12-15T15:00:00.000Z')
    );

    expect(toTitles(shown)).toEqual(['Pay rent', 'Older', 'Newer']);
  });

  it('finds that the last order of "Errands" differs from the title order, and puts a task without a place last', () => {
    const createdAt = '2026-12-10T15:00:00.000Z';
    const lastOrder = ['Pay rent', 'Buy milk', 'Call bank'];
    const titleOrder = [
      { id: 'Buy milk', createdAt },
      { id: 'Call bank', createdAt },
      { id: 'Fix sink', createdAt },
      { id: 'Pay rent', createdAt },
    ];

    expect(isLastOrderDifferent(lastOrder, titleOrder)).toBe(true);
    expect(toLastOrder(lastOrder, titleOrder)).toEqual([
      'Pay rent',
      'Buy milk',
      'Call bank',
      'Fix sink',
    ]);
  });

  it('finds no difference for a view without a manual order, and for the same order', () => {
    const createdAt = '2026-12-10T15:00:00.000Z';
    const shown = [
      { id: 'Buy milk', createdAt },
      { id: 'Pay rent', createdAt },
    ];

    expect(isLastOrderDifferent([], shown)).toBe(false);
    expect(isLastOrderDifferent(['Buy milk', 'Fix sink', 'Pay rent'], shown)).toBe(false);
  });

  it('resets "Errands" to the order it was opened with, and keeps the joined "Fix sink" last', () => {
    const sorts = [{ property: 'manual' as const, direction: 'ascending' as const }];
    const opened = { sorts, manualOrder: ['Pay rent', 'Buy milk'] };
    const order = toResetOrder(opened, ['Buy milk', 'Pay rent', 'Fix sink']);

    expect(order).toEqual(['Pay rent', 'Buy milk', 'Fix sink']);
  });

  it('keeps the places of joined tasks when a manual view was empty when it was opened', () => {
    const sorts = [{ property: 'manual' as const, direction: 'ascending' as const }];

    const order = toResetOrder({ sorts, manualOrder: [] }, ['Buy milk', 'Pay rent']);

    expect(order).toEqual(['Buy milk', 'Pay rent']);
  });

  it('resets to no manual order when the view was opened without one', () => {
    const sorts = [{ property: 'title' as const, direction: 'ascending' as const }];

    const order = toResetOrder({ sorts, manualOrder: [] }, ['Buy milk', 'Pay rent']);

    expect(order).toEqual([]);
  });

  it('adds "Fix sink" from the phone at the end of the order from the laptop', () => {
    const order = toOrderWithJoinedTasks(['Buy milk', 'Pay rent'], ['Fix sink']);

    expect(order).toEqual(['Buy milk', 'Pay rent', 'Fix sink']);
  });

  it('accepts Manual alone, and refuses it beside another sort', () => {
    const manual = { property: 'manual', direction: 'ascending' };
    const due = { property: 'due', direction: 'ascending' };

    expect(taskViewSortsSchema.safeParse([manual]).success).toBe(true);
    expect(taskViewSortsSchema.safeParse([manual, due]).success).toBe(false);
  });
});
