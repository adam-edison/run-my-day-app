import { describe, expect, it } from 'vitest';

import type { DayAndTimeVersion } from '../../src/day-and-time/day-and-time.domain';
import {
  onRule,
  openPlan,
  planView,
  readCalendar,
  readRows,
  readWeek,
  toFilteredView,
  toPlanInput,
  toPlanTask,
} from '../_fixtures/task-view-plan/plan-tasks';

const everyDay = { frequency: 'daily', interval: 1, skipWeekends: false } as const;

const newYorkVersion: DayAndTimeVersion = {
  effectiveFrom: '2026-01-01T00:00:00.000Z',
  dayStartsAt: '04:00',
  timeZoneMode: 'fixed',
  timeZone: 'America/New_York',
  firstDayOfWeek: 'monday',
};

describe('the tasks of a day in the plan', () => {
  it('checks the filter "due is today" for each day as if that day were today', () => {
    const view = toFilteredView({ property: 'due', operator: 'is', value: { daysFromToday: 0 } });
    const input = toPlanInput(
      [
        toPlanTask(['Late', 5, '2026-12-22']),
        toPlanTask(['Stretch', 5, '2026-12-23'], onRule(everyDay)),
        toPlanTask(['Pay rent', 5, '2026-12-25']),
        toPlanTask(['Someday', 5, null]),
      ],
      { view }
    );

    expect(readWeek(input).slice(0, 3)).toEqual([
      'Today 23 | Stretch | 5 min',
      'Thu 24 | Stretch | 5 min',
      'Fri 25 | Stretch, Pay rent | 10 min',
    ]);
    expect(openPlan(input).anyDay).toEqual([]);
  });

  it('keeps the sort and the manual order of the view on each day', () => {
    const later = '2026-12-24';
    const [milk, call, pay] = [
      toPlanTask(['Buy milk', 5, later]),
      toPlanTask(['Call bank', 5, later]),
      toPlanTask(['Pay rent', 5, later]),
    ];
    const byTitle = { property: 'title', direction: 'descending' } as const;
    const manual = { property: 'manual', direction: 'ascending' } as const;
    const manualOrder = [call.id, pay.id, milk.id];
    const sorted = toPlanInput([milk, call, pay], { view: { ...planView, sorts: [byTitle] } });
    const placed = { ...planView, sorts: [manual], manualOrder };

    expect(readWeek(sorted)[1]).toBe('Thu 24 | Pay rent, Call bank, Buy milk | 15 min');
    expect(readWeek(toPlanInput([milk, call, pay], { view: placed }))[1]).toBe(
      'Thu 24 | Call bank, Pay rent, Buy milk | 15 min'
    );
  });

  it('starts at your day, and gives a due time before the start of the day to the day before', () => {
    const due = { date: '2026-12-25', time: '02:00', isOptional: false };
    const late = toPlanTask(['Night shift', 5, '2026-12-25'], null, { due });
    const input = toPlanInput([late], {
      now: '2026-12-24T06:00:00.000Z',
      dayAndTimeHistory: [newYorkVersion],
    });

    expect(readWeek(input).slice(0, 3)).toEqual([
      'Today 23 |  | no time',
      'Thu 24 | Night shift | 5 min',
      'Fri 25 |  | no time',
    ]);
  });

  it('shows a task whose time passed today as overdue, and an optional one not', () => {
    const due = { date: '2026-12-23', time: '09:00', isOptional: false };
    const input = toPlanInput([
      toPlanTask(['Call bank', 5, null], null, { due }),
      toPlanTask(['Vitamins', 1, null], null, { due: { ...due, isOptional: true } }),
    ]);

    expect(readCalendar(input, { span: 'month' }).rows).toEqual([
      'Call bank | Today 09:00 | overdue',
      'Vitamins | 1 min',
    ]);
  });

  it('has each day once across a change to daylight saving time', () => {
    const input = toPlanInput([toPlanTask(['Stretch', 5, '2027-03-12'], onRule(everyDay))], {
      now: '2027-03-12T15:00:00.000Z',
      dayAndTimeHistory: [newYorkVersion],
    });

    expect(readWeek(input)).toEqual([
      'Today 12 | Stretch | 5 min',
      'Sat 13 | Stretch | 5 min',
      'Sun 14 | Stretch | 5 min',
      'Mon 15 | Stretch | 5 min',
      'Tue 16 | Stretch | 5 min',
      'Wed 17 | Stretch | 5 min',
      'Thu 18 | Stretch | 5 min',
    ]);
  });

  it('reads the due date of an overdue task in a month where it comes up once', () => {
    const input = toPlanInput([toPlanTask(['Pay rent', 5, '2026-12-21'])]);
    const { rows } = readCalendar(input, { span: 'year' });

    expect(rows).toEqual(['Pay rent | Mon | overdue']);
    expect(readRows(openPlan(input).anyDay)).toEqual([]);
  });
});
