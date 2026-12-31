import { describe, expect, it } from 'vitest';

import {
  onRule,
  openPlan,
  readCalendar,
  readFittingSpan,
  readRows,
  readWeek,
  toPlanInput,
  toPlanTask,
} from '../_fixtures/task-view-plan/plan-tasks';

const cleaningTasks = [
  toPlanTask(
    ['Vacuum the living room', 20, '2026-12-25'],
    onRule({ frequency: 'weekly', interval: 1, days: ['monday', 'friday'] })
  ),
  toPlanTask(
    ['Dust the shelves', 10, '2026-12-23'],
    onRule({ frequency: 'weekly', interval: 1, days: ['wednesday'] })
  ),
  toPlanTask(
    ['Mop the kitchen floor', 15, '2026-12-22'],
    onRule({ frequency: 'weekly', interval: 2, days: ['tuesday'] })
  ),
  toPlanTask(
    ['Clean the bathroom', 25, '2026-12-31'],
    onRule({ frequency: 'weekly', interval: 2, days: ['thursday'] })
  ),
  toPlanTask(
    ['Wash the windows', 45, '2026-12-26'],
    onRule({ frequency: 'weekly', interval: 3, days: ['saturday'] })
  ),
  toPlanTask(
    ['Clean the oven', 40, '2027-01-16'],
    onRule({ frequency: 'weekly', interval: 4, days: ['saturday'] })
  ),
  toPlanTask(
    ['Change the water filter', 15, '2027-01-16'],
    onRule({ frequency: 'yearly', interval: 1, month: 1, day: 16 })
  ),
  toPlanTask(['Sort the cleaning closet', 45, null]),
].map((task, index) => ({ ...task, createdAt: `2026-12-0${index + 1}T10:00:00.000Z` }));

describe('the plan of the view "Cleaning" on Wednesday, December 23', () => {
  it('opens Month, because most of its tasks repeat every 2 to 4 weeks', () => {
    expect(readFittingSpan(cleaningTasks)).toBe('month');
  });

  it('shows 7 days from today, with the overdue task on today and the empty days', () => {
    const input = toPlanInput(cleaningTasks);

    expect(openPlan(input).title).toBe('Dec 23 2026 to Dec 29 2026');
    expect(readWeek(input)).toEqual([
      'Today 23 | Dust the shelves, Mop the kitchen floor | 25 min',
      'Thu 24 |  | no time',
      'Fri 25 | Vacuum the living room | 20 min',
      'Sat 26 | Wash the windows | 45 min',
      'Sun 27 |  | no time',
      'Mon 28 | Vacuum the living room | 20 min',
      'Tue 29 |  | no time',
    ]);
  });

  it('shows 5 weeks with the total of each day, and today chosen first', () => {
    const month = readCalendar(toPlanInput(cleaningTasks), { span: 'month' });

    expect(month.title).toBe('Dec 21 2026 to Jan 24 2027');
    expect(month.cells).toHaveLength(35);
    expect(month.times).toEqual([
      '23 | 25 m',
      '25 | 20 m',
      '26 | 45 m',
      '28 | 20 m',
      '30 | 10 m',
      '31 | 25 m',
      'Jan 1 | 20 m',
      '4 | 20 m',
      '5 | 15 m',
      '6 | 10 m',
      '8 | 20 m',
      '11 | 20 m',
      '13 | 10 m',
      '14 | 25 m',
      '15 | 20 m',
      '16 | 1 h 40 m',
      '18 | 20 m',
      '19 | 15 m',
      '20 | 10 m',
      '22 | 20 m',
    ]);
    expect(month.chosenTitle).toBe('Wednesday, Dec 23 · 25 min');
    expect(month.rows).toEqual(['Dust the shelves | 10 min', 'Mop the kitchen floor | 15 min']);
  });

  it('shows the three tasks that come up on January 16, with their times', () => {
    const month = readCalendar(toPlanInput(cleaningTasks), {
      span: 'month',
      chosenId: '2027-01-16',
    });

    expect(month.chosenTitle).toBe('Saturday, Jan 16 · 1 h 40 min');
    expect(month.rows).toEqual([
      'Wash the windows | 45 min',
      'Clean the oven | 40 min',
      'Change the water filter | 15 min',
    ]);
  });

  it('shows 12 months, and lists each task of a month once with how many times it comes up and its total time', () => {
    const year = readCalendar(toPlanInput(cleaningTasks), { span: 'year', chosenId: '2027-01' });

    expect(year.title).toBe('Dec 2026 to Nov 2027');
    expect(year.cells).toHaveLength(12);
    expect(year.times.slice(0, 2)).toEqual(['Dec | 2 h 25 m', 'Jan 2027 | 6 h 40 m']);
    expect(year.chosenTitle).toBe('January 2027 · 6 h 40 min');
    expect(year.rows).toEqual([
      'Vacuum the living room | 9 times, 20 min each | 3 h',
      'Dust the shelves | 4 times, 10 min each | 40 min',
      'Mop the kitchen floor | 2 times, 15 min each | 30 min',
      'Clean the bathroom | 2 times, 25 min each | 50 min',
      'Wash the windows | 1 time | 45 min',
      'Clean the oven | 1 time | 40 min',
      'Change the water filter | 1 time | 15 min',
    ]);
  });

  it('lists the task without a due date once in each span, apart from the days', () => {
    const input = toPlanInput(cleaningTasks);

    for (const span of ['week', 'month', 'year'] as const) {
      expect(readRows(openPlan(input, { span }).anyDay)).toEqual([
        'Sort the cleaning closet | 45 min',
      ]);
    }
  });
});
