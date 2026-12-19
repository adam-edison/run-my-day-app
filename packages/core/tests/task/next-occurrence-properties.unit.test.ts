import fc from 'fast-check';
import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';

import {
  dates,
  daySets,
  intervals,
  repeats,
  toDayOfTheWeek,
  toDaysBetween,
} from '../_fixtures/repeat-arbitraries';
import { toNextOccurrence } from '../../src/task/next-occurrence.helpers';
import { isRepeatComingDue } from '../../src/task/repeat-coming-due.helpers';

describe('next occurrence properties', () => {
  it('lands after the old due date by due dates, and after today by completion date', () => {
    const inputs = fc.record({ repeat: repeats, dueDate: dates, today: dates });

    fc.assert(
      fc.property(inputs, ({ repeat, dueDate, today }) => {
        const next = toNextOccurrence({ repeat, dueDate, today, firstDayOfWeek: 'monday' });
        const earliest = repeat.type === 'dueDates' ? dueDate : today;

        expect(next.type).toBe('moved');
        expect(next.type === 'moved' && Temporal.PlainDate.compare(next.dueDate, earliest)).toBe(1);
      })
    );
  });

  it('keeps the gap: N days after completion lands N days after today', () => {
    fc.assert(
      fc.property(intervals, dates, dates, (interval, dueDate, today) => {
        const next = toNextOccurrence({
          repeat: { type: 'completionDate', interval, unit: 'days', ends: { type: 'never' } },
          dueDate,
          today,
          firstDayOfWeek: 'monday',
        });

        expect(next.type === 'moved' && toDaysBetween(today, next.dueDate)).toBe(interval);
      })
    );
  });

  it('keeps the rhythm: every N weeks on the due date weekday lands N weeks after the due date', () => {
    fc.assert(
      fc.property(intervals, dates, dates, (interval, dueDate, today) => {
        const next = toNextOccurrence({
          repeat: {
            type: 'dueDates',
            ifMissed: 'oweAll',
            rule: { frequency: 'weekly', interval, days: [toDayOfTheWeek(dueDate)] },
            ends: { type: 'never' },
          },
          dueDate,
          today,
          firstDayOfWeek: 'monday',
        });

        expect(next.type === 'moved' && toDaysBetween(dueDate, next.dueDate)).toBe(7 * interval);
      })
    );
  });

  it('lands weekly on the first chosen day after the due date', () => {
    const inputs = fc.record({ chosenDays: daySets, dueDate: dates });

    fc.assert(
      fc.property(inputs, ({ chosenDays, dueDate }) => {
        const next = toNextOccurrence({
          repeat: {
            type: 'dueDates',
            ifMissed: 'oweAll',
            rule: { frequency: 'weekly', interval: 1, days: chosenDays },
            ends: { type: 'never' },
          },
          dueDate,
          today: dueDate,
          firstDayOfWeek: 'monday',
        });
        const nextDate = next.type === 'moved' ? next.dueDate : dueDate;
        const start = Temporal.PlainDate.from(dueDate);
        const daysAfterDue = toDaysBetween(dueDate, nextDate);
        const skippedChosenDays = Array.from({ length: daysAfterDue - 1 }, (_, index) =>
          start.add({ days: index + 1 }).toString()
        )
          .map(toDayOfTheWeek)
          .filter(day => chosenDays.includes(day));

        expect(chosenDays).toContain(toDayOfTheWeek(nextDate));
        expect(daysAfterDue).toBeLessThanOrEqual(7);
        expect(skippedChosenDays).toEqual([]);
      })
    );
  });

  it('never lands daily skipping weekends, every N days other than a multiple of 7, on a Saturday or a Sunday', () => {
    fc.assert(
      fc.property(intervals, dates, (interval, dueDate) => {
        fc.pre(interval % 7 !== 0);
        const next = toNextOccurrence({
          repeat: {
            type: 'dueDates',
            ifMissed: 'oweAll',
            rule: { frequency: 'daily', interval, skipWeekends: true },
            ends: { type: 'never' },
          },
          dueDate,
          today: dueDate,
          firstDayOfWeek: 'monday',
        });
        const nextDate = next.type === 'moved' ? next.dueDate : dueDate;

        expect(Temporal.PlainDate.from(nextDate).dayOfWeek).toBeLessThanOrEqual(5);
      })
    );
  });

  it('lands the 2nd Tuesday of each month on a Tuesday from the 8th to the 14th', () => {
    fc.assert(
      fc.property(dates, dueDate => {
        const next = toNextOccurrence({
          repeat: {
            type: 'dueDates',
            ifMissed: 'oweAll',
            rule: {
              frequency: 'monthly',
              interval: 1,
              on: { type: 'position', position: 2, day: 'tuesday' },
            },
            ends: { type: 'never' },
          },
          dueDate,
          today: dueDate,
          firstDayOfWeek: 'monday',
        });
        const nextDate = Temporal.PlainDate.from(next.type === 'moved' ? next.dueDate : dueDate);

        expect(nextDate.dayOfWeek).toBe(2);
        expect(nextDate.day).toBeGreaterThanOrEqual(8);
        expect(nextDate.day).toBeLessThanOrEqual(14);
      })
    );
  });

  it('finds a next due date exactly when a late-month or February 29 repeat can come due again', () => {
    const lateMonthRules = fc.oneof(
      fc.record({
        frequency: fc.constant('monthly' as const),
        interval: fc.integer({ min: 1, max: 60 }),
        on: fc.record({ type: fc.constant('day' as const), day: fc.integer({ min: 29, max: 31 }) }),
      }),
      fc.record({
        frequency: fc.constant('yearly' as const),
        interval: fc.integer({ min: 1, max: 50 }),
        month: fc.constant(2),
        day: fc.constant(29),
      })
    );

    fc.assert(
      fc.property(lateMonthRules, dates, (rule, dueDate) => {
        const repeat = {
          type: 'dueDates' as const,
          ifMissed: 'oweAll' as const,
          rule,
          ends: { type: 'never' as const },
        };
        const isComingDue = isRepeatComingDue({ due: { date: dueDate }, repeat });
        const input = { repeat, dueDate, today: dueDate, firstDayOfWeek: 'monday' as const };

        if (isComingDue) {
          expect(toNextOccurrence(input).type).toBe('moved');
        } else {
          expect(() => toNextOccurrence(input)).toThrow();
        }
      })
    );
  });
});
