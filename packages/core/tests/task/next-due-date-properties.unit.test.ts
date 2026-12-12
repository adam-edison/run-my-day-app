import fc from 'fast-check';
import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';

import {
  bases,
  dates,
  daySets,
  intervals,
  requireDate,
  rules,
  toDayOfTheWeek,
  toDaysBetween,
  toLaterDate,
} from '../_fixtures/repeat-arbitraries';
import { toNextDueDate } from '../../src/task/next-due-date.helpers';

describe('next due date properties', () => {
  it('always lands after today and, by due date, after the old due date', () => {
    const inputs = fc.record({ rule: rules, basis: bases, dueDate: dates, today: dates });

    fc.assert(
      fc.property(inputs, ({ rule, basis, dueDate, today }) => {
        const next = requireDate(
          toNextDueDate({
            repeat: { type: 'rule', rule, basis, ifMissed: 'stayOverdue', ends: { type: 'never' } },
            dueDate,
            today,
            firstDayOfWeek: 'monday',
          })
        );
        const earliest = basis === 'dueDate' ? toLaterDate(dueDate, today) : today;

        expect(Temporal.PlainDate.compare(next, earliest)).toBe(1);
      })
    );
  });

  it('keeps the gap: every N days by completion date lands N days after today', () => {
    fc.assert(
      fc.property(intervals, dates, dates, (interval, dueDate, today) => {
        const next = requireDate(
          toNextDueDate({
            repeat: {
              type: 'rule',
              rule: { frequency: 'daily', interval },
              basis: 'completionDate',
              ifMissed: 'stayOverdue',
              ends: { type: 'never' },
            },
            dueDate,
            today,
            firstDayOfWeek: 'monday',
          })
        );

        expect(toDaysBetween(today, next)).toBe(interval);
      })
    );
  });

  it('keeps the rhythm: every N days by due date lands on the first whole gap after the later date', () => {
    fc.assert(
      fc.property(intervals, dates, dates, (interval, dueDate, today) => {
        const next = requireDate(
          toNextDueDate({
            repeat: {
              type: 'rule',
              rule: { frequency: 'daily', interval },
              basis: 'dueDate',
              ifMissed: 'stayOverdue',
              ends: { type: 'never' },
            },
            dueDate,
            today,
            firstDayOfWeek: 'monday',
          })
        );
        const gaps = toDaysBetween(dueDate, next) / interval;
        const daysAfterLaterDate = toDaysBetween(toLaterDate(dueDate, today), next);

        expect(Number.isInteger(gaps)).toBe(true);
        expect(daysAfterLaterDate).toBeGreaterThanOrEqual(1);
        expect(daysAfterLaterDate).toBeLessThanOrEqual(interval);
      })
    );
  });

  it('lands weekly on the first chosen day after the later of the due date and today', () => {
    const inputs = fc.record({ chosenDays: daySets, basis: bases, dueDate: dates, today: dates });

    fc.assert(
      fc.property(inputs, ({ chosenDays, basis, dueDate, today }) => {
        const next = requireDate(
          toNextDueDate({
            repeat: {
              type: 'rule',
              rule: { frequency: 'weekly', interval: 1, days: chosenDays },
              basis,
              ifMissed: 'stayOverdue',
              ends: { type: 'never' },
            },
            dueDate,
            today,
            firstDayOfWeek: 'monday',
          })
        );
        const startText = basis === 'dueDate' ? toLaterDate(dueDate, today) : today;
        const start = Temporal.PlainDate.from(startText);
        const daysAfterStart = toDaysBetween(startText, next);
        const skippedDays = Array.from({ length: daysAfterStart - 1 }, (_, index) =>
          start.add({ days: index + 1 }).toString()
        );
        const skippedChosenDays = skippedDays
          .map(toDayOfTheWeek)
          .filter(day => chosenDays.includes(day));

        expect(chosenDays).toContain(toDayOfTheWeek(next));
        expect(daysAfterStart).toBeLessThanOrEqual(7);
        expect(skippedChosenDays).toEqual([]);
      })
    );
  });

  it('lands the 2nd Tuesday of each month on a Tuesday from the 8th to the 14th', () => {
    fc.assert(
      fc.property(bases, dates, dates, (basis, dueDate, today) => {
        const next = requireDate(
          toNextDueDate({
            repeat: {
              type: 'rule',
              rule: { frequency: 'monthly', interval: 1, on: { position: 2, day: 'tuesday' } },
              basis,
              ifMissed: 'stayOverdue',
              ends: { type: 'never' },
            },
            dueDate,
            today,
            firstDayOfWeek: 'monday',
          })
        );
        const nextDate = Temporal.PlainDate.from(next);

        expect(toDayOfTheWeek(next)).toBe('tuesday');
        expect(nextDate.day).toBeGreaterThanOrEqual(8);
        expect(nextDate.day).toBeLessThanOrEqual(14);
      })
    );
  });

  it('lands the last business day of each month on a weekday with no weekday after it in its month', () => {
    fc.assert(
      fc.property(bases, dates, dates, (basis, dueDate, today) => {
        const next = requireDate(
          toNextDueDate({
            repeat: {
              type: 'rule',
              rule: { frequency: 'monthly', interval: 1, on: { position: -1, day: 'weekday' } },
              basis,
              ifMissed: 'stayOverdue',
              ends: { type: 'never' },
            },
            dueDate,
            today,
            firstDayOfWeek: 'monday',
          })
        );
        const nextDate = Temporal.PlainDate.from(next);
        const laterDays = Array.from(
          { length: nextDate.daysInMonth - nextDate.day },
          (_, index) => nextDate.add({ days: index + 1 }).dayOfWeek
        );

        expect(nextDate.dayOfWeek).toBeLessThanOrEqual(5);
        expect(laterDays.every(dayOfWeek => dayOfWeek > 5)).toBe(true);
      })
    );
  });
});
