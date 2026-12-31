import { toTaskListItems } from '@run-my-day/core/task-screen';
import { describe, expect, it } from 'vitest';

import { listTaskMoves, toTaskListEntries } from '../../src/task/task-list-entries.helpers';
import { toOneStepTask } from '../_fixtures/task/one-step-task';

const items = toTaskListItems({
  tasks: ['Dust', 'Mop', 'Sweep', 'Wash'].map(title => toOneStepTask(title, title, 'ready')),
  dayAndTimeHistory: [],
  deviceTimeZone: 'America/New_York',
  now: '2026-12-31T15:00:00.000Z',
});

describe('a move in a list with Dust and Mop within the limit, and Sweep and Wash after it', () => {
  it.each([
    { title: 'Sweep', from: 3, to: 1, toIndex: 1 },
    { title: 'Dust', from: 0, to: 3, toIndex: 2 },
    { title: 'Wash', from: 4, to: 3, toIndex: 2 },
  ])('puts $title from row $from to row $to at place $toIndex of the tasks', move => {
    const entries = toTaskListEntries({
      within: items.slice(0, 2),
      after: items.slice(2),
      otherDays: [],
    });

    const moves = listTaskMoves({ items: entries, item: entries[move.from]!, toIndex: move.to });

    expect(moves).toMatchObject([{ item: { title: move.title }, toIndex: move.toIndex }]);
    expect(moves[0]?.items.map(task => task.title)).toEqual(['Dust', 'Mop', 'Sweep', 'Wash']);
  });

  it.each([
    { title: 'Mop', from: 1, to: 2 },
    { title: 'Sweep', from: 3, to: 2 },
  ])('changes nothing when $title only passes the line "After the limit"', ({ from, to }) => {
    const entries = toTaskListEntries({
      within: items.slice(0, 2),
      after: items.slice(2),
      otherDays: [],
    });

    expect(listTaskMoves({ items: entries, item: entries[from]!, toIndex: to })).toEqual([]);
  });

  it('has no line "After the limit" when every task is within the limit', () => {
    const entries = toTaskListEntries({ within: items, after: [], otherDays: [] });

    expect(entries.map(entry => entry.type)).toEqual(['task', 'task', 'task', 'task']);
  });
});

describe('a move in a list with Dust within the limit, Mop after it, and Sweep and Wash on other days', () => {
  it('puts Wash from row 5 to row 1 at place 1 of the tasks', () => {
    const [dust, mop, sweep, wash] = items;
    const entries = toTaskListEntries({
      within: [dust!],
      after: [mop!],
      otherDays: [sweep!, wash!],
    });

    const moves = listTaskMoves({ items: entries, item: entries[5]!, toIndex: 1 });

    expect(entries.map(entry => entry.type)).toEqual([
      'task',
      'afterLimit',
      'task',
      'otherDays',
      'task',
      'task',
    ]);
    expect(moves).toMatchObject([{ item: { title: 'Wash' }, toIndex: 1 }]);
  });
});
