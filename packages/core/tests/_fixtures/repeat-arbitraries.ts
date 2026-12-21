import fc from 'fast-check';
import { Temporal } from 'temporal-polyfill';

import { type DayOfTheWeek, daysOfTheWeek } from '../../src/day-and-time/day-and-time.domain';

const firstDate = Temporal.PlainDate.from('2000-01-01');

export const dates = fc
  .integer({ min: 0, max: 36_524 })
  .map(dayCount => firstDate.add({ days: dayCount }).toString());

const days = fc.constantFrom(...daysOfTheWeek);

export const daySets = fc.uniqueArray(days, { minLength: 1, maxLength: 7 });

export const intervals = fc.integer({ min: 1, max: 999 });

const monthlyOn = fc.oneof(
  fc.record({ type: fc.constant('day' as const), day: fc.integer({ min: 1, max: 28 }) }),
  fc.constant({ type: 'lastDay' as const }),
  fc.record({
    type: fc.constant('position' as const),
    position: fc.constantFrom(1 as const, 2 as const, 3 as const, 4 as const, -1 as const),
    day: days,
  })
);

const calendarRules = fc.oneof(
  fc
    .record({ frequency: fc.constant('daily' as const), interval: intervals, skip: fc.boolean() })
    .map(({ frequency, interval, skip }) => ({
      frequency,
      interval,
      skipWeekends: skip && interval % 7 !== 0,
    })),
  fc.record({ frequency: fc.constant('weekly' as const), interval: intervals, days: daySets }),
  fc.record({ frequency: fc.constant('monthly' as const), interval: intervals, on: monthlyOn }),
  fc.record({
    frequency: fc.constant('yearly' as const),
    interval: fc.integer({ min: 1, max: 50 }),
    month: fc.integer({ min: 1, max: 12 }),
    day: fc.integer({ min: 1, max: 28 }),
  })
);

const never = fc.constant({ type: 'never' as const });

export const repeats = fc.oneof(
  fc.record({
    type: fc.constant('dueDates' as const),
    rule: calendarRules,
    ifMissed: fc.constantFrom('oweAll' as const, 'stayOverdue' as const),
    ends: never,
  }),
  fc.record({
    type: fc.constant('completionDate' as const),
    interval: intervals,
    unit: fc.constantFrom('days' as const, 'weeks' as const, 'months' as const, 'years' as const),
    ends: never,
  })
);

export function toDayOfTheWeek(date: string): DayOfTheWeek {
  const plainDate = Temporal.PlainDate.from(date);
  const day = daysOfTheWeek[plainDate.dayOfWeek - 1];

  if (day === undefined) {
    throw new Error('The date has no day of the week');
  }

  return day;
}

export function toDaysBetween(earlier: string, later: string): number {
  const start = Temporal.PlainDate.from(earlier);
  const end = Temporal.PlainDate.from(later);
  return start.until(end, { largestUnit: 'days' }).days;
}
