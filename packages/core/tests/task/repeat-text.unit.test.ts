import { describe, expect, it } from 'vitest';

import { toRepeatText } from '../../src/task/repeat-text.helpers';

describe('repeat text', () => {
  it('describes daily patterns, with and without skipped weekends', () => {
    const texts = [
      toRepeatText(
        {
          type: 'dueDates',
          rule: { frequency: 'daily', interval: 1, skipWeekends: false },
          ends: { type: 'never' },
        },
        null
      ),
      toRepeatText(
        {
          type: 'dueDates',
          rule: { frequency: 'daily', interval: 3, skipWeekends: true },
          ends: { type: 'never' },
        },
        null
      ),
    ];

    expect(texts).toEqual(['daily', 'every 3 days, skipping weekends']);
  });

  it('describes weekly, every weekday, monthly, and yearly patterns', () => {
    const texts = [
      toRepeatText(
        {
          type: 'dueDates',
          rule: { frequency: 'weekly', interval: 1, days: ['thursday'] },
          ends: { type: 'never' },
        },
        null
      ),
      toRepeatText(
        {
          type: 'dueDates',
          rule: { frequency: 'weekly', interval: 2, days: ['monday', 'friday'] },
          ends: { type: 'never' },
        },
        null
      ),
      toRepeatText(
        {
          type: 'dueDates',
          rule: {
            frequency: 'weekly',
            interval: 1,
            days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
          },
          ends: { type: 'never' },
        },
        null
      ),
      toRepeatText(
        {
          type: 'dueDates',
          rule: { frequency: 'monthly', interval: 1, on: { type: 'day', day: 17 } },
          ends: { type: 'never' },
        },
        null
      ),
      toRepeatText(
        {
          type: 'dueDates',
          rule: { frequency: 'monthly', interval: 3, on: { type: 'lastDay' } },
          ends: { type: 'never' },
        },
        null
      ),
      toRepeatText(
        {
          type: 'dueDates',
          rule: {
            frequency: 'monthly',
            interval: 1,
            on: { type: 'position', position: -1, day: 'thursday' },
          },
          ends: { type: 'never' },
        },
        null
      ),
      toRepeatText(
        {
          type: 'dueDates',
          rule: { frequency: 'yearly', interval: 1, month: 12, day: 17 },
          ends: { type: 'never' },
        },
        null
      ),
    ];

    expect(texts).toEqual([
      'weekly on Thursday',
      'every 2 weeks on Monday and Friday',
      'every weekday',
      'monthly on the 17th',
      'every 3 months on the last day',
      'monthly on the last Thursday',
      'yearly on December 17',
    ]);
  });

  it('describes repeats by completion date and by specific dates', () => {
    const texts = [
      toRepeatText(
        { type: 'completionDate', interval: 7, unit: 'days', ends: { type: 'never' } },
        null
      ),
      toRepeatText(
        {
          type: 'completionDate',
          interval: 1,
          unit: 'months',
          ends: { type: 'never' },
        },
        null
      ),
      toRepeatText({ type: 'specificDates', dates: ['2026-12-16'] }, null),
      toRepeatText({ type: 'specificDates', dates: ['2026-12-16', '2026-12-18'] }, null),
    ];

    expect(texts).toEqual([
      '7 days after completion',
      '1 month after completion',
      'on 1 specific date',
      'on 2 specific dates',
    ]);
  });

  it('counts only the specific dates from the due date Friday, December 18, on', () => {
    const repeat = {
      type: 'specificDates' as const,
      dates: ['2026-12-11', '2026-12-16', '2026-12-18', '2026-12-25'],
    };

    expect(toRepeatText(repeat, '2026-12-18')).toBe('on 2 specific dates');
  });

  it('adds the end date or the times left', () => {
    const texts = [
      toRepeatText(
        {
          type: 'dueDates',
          rule: { frequency: 'daily', interval: 1, skipWeekends: false },
          ends: { type: 'onDate', date: '2027-01-31' },
        },
        null
      ),
      toRepeatText(
        {
          type: 'dueDates',
          rule: { frequency: 'daily', interval: 1, skipWeekends: false },
          ends: { type: 'afterCount', count: 1 },
        },
        null
      ),
      toRepeatText(
        {
          type: 'completionDate',
          interval: 3,
          unit: 'days',
          ends: { type: 'afterCount', count: 5 },
        },
        null
      ),
    ];

    expect(texts).toEqual([
      'daily, until January 31, 2027',
      'daily, 1 time left',
      '3 days after completion, 5 times left',
    ]);
  });
});
