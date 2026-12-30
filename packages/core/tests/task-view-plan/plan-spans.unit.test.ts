import { describe, expect, it } from 'vitest';

import type { DayAndTimeVersion } from '../../src/day-and-time/day-and-time.domain';
import {
  everyMonths,
  everyWeeks,
  onRule,
  openPlan,
  readCalendar,
  readFittingSpan,
  readWeek,
  toPlanInput,
  toPlanTask,
  toTimedTask,
} from '../_fixtures/task-view-plan/plan-tasks';

const today = '2026-12-23';

const daily = onRule({ frequency: 'daily', interval: 1, skipWeekends: false });

const yearly = onRule({ frequency: 'yearly', interval: 1, month: 12, day: 23 });

describe('the span that a plan opens', () => {
  it.each([
    ['week', [everyWeeks(1)]],
    ['month', [everyWeeks(2)]],
    ['month', [everyWeeks(5)]],
    ['month', [everyMonths(1)]],
    ['year', [everyWeeks(6)]],
    ['year', [everyMonths(2)]],
    ['year', [everyWeeks(1), toPlanTask(['Yearly', 5, today], yearly)]],
    ['month', [everyWeeks(1), everyWeeks(2)]],
    [
      'week',
      [
        toPlanTask(['A', 5, today], daily),
        toPlanTask(['B', 5, today], daily),
        toPlanTask(['C', 5, today], daily),
        everyMonths(1),
      ],
    ],
    ['month', [toPlanTask(['Once', 5, today]), toPlanTask(['Any day', 5, null])]],
    ['month', []],
  ])('opens %s', (span, tasks) => {
    expect(readFittingSpan(tasks)).toBe(span);
  });

  it('does not count a Done task, or a task on its last date', () => {
    const ends = { type: 'afterCount', count: 1, completedCount: 0 } as const;
    const last = onRule({ frequency: 'daily', interval: 1, skipWeekends: false }, { ends });
    const done = toPlanTask(['Done', 5, today], daily, { status: 'done' });

    expect(readFittingSpan([done, toPlanTask(['Last', 5, today], last)])).toBe('month');
  });
});

describe('the days of a span', () => {
  it('moves by 7 days, 5 weeks, and 12 months, and not before today', () => {
    const input = toPlanInput([]);

    expect(openPlan(input)).toMatchObject({
      title: 'Dec 23 2026 to Dec 29 2026',
      canMoveBack: false,
    });
    expect(openPlan(input, { move: 1 })).toMatchObject({
      title: 'Dec 30 2026 to Jan 5 2027',
      canMoveBack: true,
    });
    expect(openPlan(input, { move: 2 }).title).toBe('Jan 6 2027 to Jan 12 2027');
    expect(openPlan(input, { span: 'month', move: 1 }).title).toBe('Jan 25 2027 to Feb 28 2027');
    expect(openPlan(input, { span: 'year', move: 1 }).title).toBe('Dec 2027 to Nov 2028');
  });

  it('still shows a daily task 60 years from now', () => {
    const input = toPlanInput([toPlanTask(['Daily', 5, today], daily)]);

    expect(readCalendar(input, { span: 'year', move: 60 }).times).toHaveLength(12);
  });

  it('includes February 29 of a leap year', () => {
    const input = toPlanInput([toPlanTask(['Leap', 5, '2028-02-29'])]);

    expect(readCalendar(input, { span: 'year', move: 1, chosenId: '2028-02' }).rows).toEqual([
      'Leap | Tue, Feb 29',
    ]);
  });

  it('starts each week of the calendar on the first day of the week in the settings', () => {
    const sunday: DayAndTimeVersion = {
      effectiveFrom: '2026-01-01T00:00:00.000Z',
      dayStartsAt: '04:00',
      timeZoneMode: 'fixed',
      timeZone: 'America/New_York',
      firstDayOfWeek: 'sunday',
    };
    const input = toPlanInput([], { dayAndTimeHistory: [sunday] });
    const { title, content } = openPlan(input, { span: 'month' });

    expect(title).toBe('Dec 20 2026 to Jan 23 2027');
    expect(content).toMatchObject({
      weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    });
  });

  it('marks today and the days before it, and keeps a past day from being chosen', () => {
    const { cells, chosenTitle } = readCalendar(toPlanInput([]), {
      span: 'month',
      chosenId: '2026-12-22',
    });

    expect(cells.filter(cell => cell.isPast).map(cell => cell.id)).toEqual([
      '2026-12-21',
      '2026-12-22',
    ]);
    expect(cells.filter(cell => cell.isToday).map(cell => cell.id)).toEqual(['2026-12-23']);
    expect(cells.filter(cell => cell.isChosen).map(cell => cell.id)).toEqual(['2026-12-23']);
    expect(chosenTitle).toBe('Wednesday, Dec 23');
  });

  it('compares each day with the busiest day on the screen', () => {
    const input = toPlanInput([
      toPlanTask(['Dust', 20, '2026-12-24']),
      toPlanTask(['Move', 100, '2026-12-25']),
    ]);
    const { cells } = readCalendar(input, { span: 'month' });
    const shares = cells.slice(2, 5).map(cell => [cell.label, cell.shareOfBusiest]);

    expect(shares).toEqual([
      ['Wednesday, Dec 23, no tasks', 0],
      ['Thursday, Dec 24, 20 min', 0.2],
      ['Friday, Dec 25, 1 h 40 min', 1],
    ]);
  });

  it('rounds the total of a cell to minutes, and keeps short and long totals readable', () => {
    const input = toPlanInput([
      toTimedTask('A', 45, '2026-12-23'),
      toTimedTask('B', 3630, '2026-12-24'),
      toPlanTask(['C', 1439, '2026-12-25']),
      toPlanTask(['D', 1439, '2026-12-25']),
    ]);

    expect(readCalendar(input, { span: 'month' }).times).toEqual([
      '23 | 45 s',
      '24 | 1 h 1 m',
      '25 | 47 h 58 m',
    ]);
    expect(readWeek(input)[1]).toBe('Thu 24 | B | 1 h 1 min');
  });
});
