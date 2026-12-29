import { describe, expect, it } from 'vitest';

import {
  onRule,
  openPlan,
  readCalendar,
  readDates,
  readWeek,
  toFilteredView,
  toPlanInput,
  toPlanTask,
} from '../_fixtures/task-view-plan/plan-tasks';

const onFriday = { now: '2026-12-18T15:00:00.000Z' };

const everyDay = { frequency: 'daily', interval: 1, skipWeekends: false } as const;

describe('the days when a task comes up', () => {
  it('puts an overdue task once on today, and then on the later dates of its repeat', () => {
    const days = ['monday', 'wednesday', 'friday'] as const;
    const repeat = onRule({ frequency: 'weekly', interval: 1, days: [...days] });
    const input = toPlanInput([toPlanTask(['Run', 30, '2026-12-14'], repeat)], onFriday);

    expect(readDates(input).slice(0, 4)).toEqual([
      '2026-12-18',
      '2026-12-21',
      '2026-12-23',
      '2026-12-25',
    ]);
  });

  it('puts a task that keeps just one missed date on the same days', () => {
    const repeat = onRule(
      { frequency: 'weekly', interval: 1, days: ['monday'] },
      { ifMissed: 'stayOverdue' }
    );
    const input = toPlanInput([toPlanTask(['Run', 30, '2026-11-30'], repeat)], onFriday);

    expect(readDates(input)).toEqual([
      '2026-12-18',
      '2026-12-21',
      '2026-12-28',
      '2027-01-04',
      '2027-01-11',
    ]);
  });

  it('counts a repeat by completion date on from each day it comes up', () => {
    const repeat = {
      type: 'completionDate',
      interval: 3,
      unit: 'days',
      ends: { type: 'never' },
    } as const;
    const dueToday = toPlanTask(['Water plants', 5, '2026-12-18'], repeat);
    const overdue = toPlanTask(['Water plants', 5, '2026-12-10'], repeat);
    const expected = ['2026-12-18', '2026-12-21', '2026-12-24', '2026-12-27'];

    expect(readDates(toPlanInput([dueToday], onFriday)).slice(0, 4)).toEqual(expected);
    expect(readDates(toPlanInput([overdue], onFriday)).slice(0, 4)).toEqual(expected);
  });

  it('counts a repeat by completion date from your day when the time is before the start of the day', () => {
    const daily = {
      type: 'completionDate',
      interval: 1,
      unit: 'days',
      ends: { type: 'never' },
    } as const;
    const due = { date: '2026-12-24', time: '02:00', isOptional: false };
    const water = toPlanTask(['Water plants', 5, null], { ...daily, interval: 3 }, { due });
    const stretch = toPlanTask(['Stretch', 5, null], daily, { due });

    expect(readDates(toPlanInput([water])).slice(0, 4)).toEqual([
      '2026-12-23',
      '2026-12-25',
      '2026-12-27',
      '2026-12-29',
    ]);
    expect(readDates(toPlanInput([stretch])).slice(0, 4)).toEqual([
      '2026-12-23',
      '2026-12-24',
      '2026-12-25',
      '2026-12-26',
    ]);
  });

  it('stops after the number of times that is left, and after an end date', () => {
    const afterCount = { type: 'afterCount', count: 3, completedCount: 1 } as const;
    const onDate = { type: 'onDate', date: '2026-12-20' } as const;
    const counted = toPlanTask(['A', 5, '2026-12-18'], onRule(everyDay, { ends: afterCount }));
    const dated = toPlanTask(['B', 5, '2026-12-18'], onRule(everyDay, { ends: onDate }));

    expect(readDates(toPlanInput([counted], onFriday))).toEqual(['2026-12-18', '2026-12-19']);
    expect(readDates(toPlanInput([dated], onFriday))).toEqual([
      '2026-12-18',
      '2026-12-19',
      '2026-12-20',
    ]);
  });

  it('shows a one-time task and a task with specific dates only on their dates', () => {
    const once = toPlanTask(['Pay rent', 5, '2026-12-21']);
    const dates = ['2026-12-19', '2027-01-02', '2027-01-09'];
    const chosen = toPlanTask(['Trash', 5, '2026-12-19'], { type: 'specificDates', dates });

    expect(readDates(toPlanInput([once], onFriday))).toEqual(['2026-12-21']);
    expect(readDates(toPlanInput([chosen], onFriday))).toEqual(dates);
  });

  it('alternates two tasks of a 2-week cycle on different days of the week', () => {
    const upstairs = onRule({ frequency: 'weekly', interval: 2, days: ['tuesday'] });
    const downstairs = onRule({ frequency: 'weekly', interval: 2, days: ['thursday'] });
    const input = toPlanInput([
      toPlanTask(['Upstairs', 5, '2026-12-29'], upstairs),
      toPlanTask(['Downstairs', 5, '2027-01-07'], downstairs),
    ]);

    expect(readDates(input)).toEqual(['2026-12-29', '2027-01-07', '2027-01-12', '2027-01-21']);
  });

  it('skips weekends, and skips a month without a 31st', () => {
    const weekdays = { frequency: 'daily', interval: 1, skipWeekends: true } as const;
    const work = toPlanTask(['Work', 5, '2026-12-23'], onRule(weekdays));
    const on = { type: 'day', day: 31 } as const;
    const rule = onRule({ frequency: 'monthly', interval: 1, on });
    const report = toPlanTask(['Report', 60, '2026-12-31'], rule);
    const year = readCalendar(toPlanInput([report]), { span: 'year' });

    expect(readWeek(toPlanInput([work])).filter(day => day.includes('Work'))).toEqual([
      'Today 23 | Work | 5 min',
      'Thu 24 | Work | 5 min',
      'Fri 25 | Work | 5 min',
      'Mon 28 | Work | 5 min',
      'Tue 29 | Work | 5 min',
    ]);
    expect(year.times).toEqual([
      'Dec | 1 h',
      'Jan 2027 | 1 h',
      'Mar | 1 h',
      'May | 1 h',
      'Jul | 1 h',
      'Aug | 1 h',
      'Oct | 1 h',
    ]);
  });

  it('shows a repeat that never comes up again only on its due date', () => {
    const rule = onRule({ frequency: 'monthly', interval: 12, on: { type: 'day', day: 31 } });
    const input = toPlanInput([toPlanTask(['Report', 5, '2027-02-28'], rule)]);

    expect(readCalendar(input, { span: 'year' }).times).toEqual(['Feb | 5 min']);
  });

  it('never shows a Done, Canceled, or Archived task, with or without a due date', () => {
    const view = toFilteredView({
      property: 'status',
      operator: 'isAnyOf',
      value: ['done', 'canceled', 'archived'],
    });
    const tasks = (['done', 'canceled', 'archived'] as const).flatMap(status => [
      toPlanTask(['A', 5, '2026-12-23'], onRule(everyDay), { status }),
      toPlanTask(['B', 5, null], null, { status }),
    ]);

    expect(readDates(toPlanInput(tasks, { view }))).toEqual([]);
    expect(openPlan(toPlanInput(tasks, { view })).anyDay).toEqual([]);
  });
});
