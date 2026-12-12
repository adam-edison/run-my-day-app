import fc from 'fast-check';
import { Temporal } from 'temporal-polyfill';

import { type DayOfTheWeek, daysOfTheWeek } from '../../src/day-and-time/day-and-time.domain';
import type { NextDueDate } from '../../src/task/repeat.domain';

const firstDate = Temporal.PlainDate.from('2000-01-01');

export const dates = fc
  .integer({ min: 0, max: 36_524 })
  .map(dayCount => firstDate.add({ days: dayCount }).toString());

const days = fc.constantFrom(...daysOfTheWeek);

export const daySets = fc.uniqueArray(days, { minLength: 1, maxLength: 7 });

export const intervals = fc.integer({ min: 1, max: 999 });

export const bases = fc.constantFrom('dueDate' as const, 'completionDate' as const);

const monthlyOn = fc.record({
  position: fc.constantFrom(1 as const, 2 as const, 3 as const, 4 as const, -1 as const),
  day: fc.constantFrom(...daysOfTheWeek, 'weekday' as const, 'day' as const),
});

export const rules = fc.oneof(
  intervals.map(interval => ({ frequency: 'daily' as const, interval })),
  fc.record({
    frequency: fc.constant('weekly' as const),
    interval: intervals,
    days: fc.uniqueArray(days, { maxLength: 7 }),
  }),
  fc.record({
    frequency: fc.constant('monthly' as const),
    interval: intervals,
    on: fc.option(monthlyOn, { nil: null }),
  }),
  fc.integer({ min: 1, max: 50 }).map(interval => ({ frequency: 'yearly' as const, interval }))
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

export function toLaterDate(first: string, second: string): string {
  return Temporal.PlainDate.compare(first, second) > 0 ? first : second;
}

export function requireDate(next: NextDueDate): string {
  if (next.type === 'ended') {
    throw new Error('The repeat has no next due date');
  }

  return next.date;
}
