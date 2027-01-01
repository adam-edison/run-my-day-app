import { toTaskListItems } from '@run-my-day/core/task-screen';
import { describe, expect, it } from 'vitest';

import { listTaskMoves, toTaskListEntries } from '../../src/task/task-list-entries.helpers';
import { toOneStepTask } from '../_fixtures/task/one-step-task';

const limit = { unit: 'tasks' as const, count: 2 };

const items = toTaskListItems({
  tasks: ['Dust', 'Mop', 'Sweep', 'Wash'].map(title => toOneStepTask(title, title, 'ready')),
  skippedTasks: [],
  dayAndTimeHistory: [],
  deviceTimeZone: 'America/New_York',
  now: '2026-12-31T15:00:00.000Z',
});

describe('a move in a list with Dust and Mop within the limit, and Sweep and Wash after it', () => {
  it.each([
    { title: 'Sweep', from: 4, to: 2, toIndex: 1 },
    { title: 'Dust', from: 1, to: 4, toIndex: 2 },
    { title: 'Wash', from: 5, to: 4, toIndex: 2 },
  ])('puts $title from row $from to row $to at place $toIndex of the tasks', move => {
    const parts = { tooLong: [], within: items.slice(0, 2), after: items.slice(2), notDue: [] };
    const entries = toTaskListEntries(parts, limit);

    const moves = listTaskMoves({ items: entries, item: entries[move.from]!, toIndex: move.to });

    expect(moves).toMatchObject([{ item: { title: move.title }, toIndex: move.toIndex }]);
    expect(moves[0]?.items.map(task => task.title)).toEqual(['Dust', 'Mop', 'Sweep', 'Wash']);
  });

  it.each([
    { title: 'Mop', from: 2, to: 3 },
    { title: 'Sweep', from: 4, to: 3 },
  ])('changes nothing when $title only passes the line "After the limit"', ({ from, to }) => {
    const parts = { tooLong: [], within: items.slice(0, 2), after: items.slice(2), notDue: [] };
    const entries = toTaskListEntries(parts, limit);

    expect(listTaskMoves({ items: entries, item: entries[from]!, toIndex: to })).toEqual([]);
  });

  it('has no line "After the limit" when every task is within the limit', () => {
    const parts = { tooLong: [], within: items, after: [], notDue: [] };
    const entries = toTaskListEntries(parts, limit);

    expect(entries.map(entry => entry.type)).toEqual(['within', 'task', 'task', 'task', 'task']);
  });
});

describe('a move in a list with Dust within the limit, Mop after it, and Sweep and Wash not due yet', () => {
  it('puts Wash from row 6 to row 2 at place 1 of the tasks', () => {
    const [dust, mop, sweep, wash] = items;
    const parts = { tooLong: [], within: [dust!], after: [mop!], notDue: [sweep!, wash!] };
    const entries = toTaskListEntries(parts, limit);

    const moves = listTaskMoves({ items: entries, item: entries[6]!, toIndex: 2 });

    expect(entries.map(entry => entry.type)).toEqual([
      'within',
      'task',
      'afterLimit',
      'task',
      'notDue',
      'task',
      'task',
    ]);
    expect(moves).toMatchObject([{ item: { title: 'Wash' }, toIndex: 1 }]);
  });
});

describe('a list with Dust of 5 minutes, which is longer than the limit of 1 minute', () => {
  it('has the step "Wipe the shelves" below Dust, and no row for the step "Mop" of Mop', () => {
    const [dust, mop] = items;
    const steps = dust!.steps.map(step => ({ ...step, title: 'Wipe the shelves' }));
    const parts = { tooLong: [{ ...dust!, steps }, mop!], within: [], after: [], notDue: [] };

    const entries = toTaskListEntries(parts, { unit: 'minutes', count: 1 });

    expect(entries).toMatchObject([
      { type: 'tooLong' },
      { type: 'task', task: { title: 'Dust' } },
      { type: 'tooLongStep', step: { stepTitle: 'Wipe the shelves', estimateSeconds: 300 } },
      { type: 'task', task: { title: 'Mop' } },
    ]);
  });
});
