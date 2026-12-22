import { describe, expect, it } from 'vitest';

import { toRowRepeatEndText, toRowRepeatText } from '../../src/task/task-details-text.helpers';

const base = {
  type: 'dueDates' as const,
  ifMissed: 'oweAll' as const,
  ends: { type: 'never' as const },
};

describe('repeat text in a task row', () => {
  it('names the days of each kind of repeat in a short form', () => {
    const texts = [
      toRowRepeatText({
        ...base,
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
      }),
      toRowRepeatText({
        ...base,
        rule: { frequency: 'daily', interval: 1, skipWeekends: true },
      }),
      toRowRepeatText({
        ...base,
        rule: { frequency: 'daily', interval: 3, skipWeekends: true },
      }),
      toRowRepeatText({
        ...base,
        rule: { frequency: 'weekly', interval: 1, days: ['monday', 'thursday'] },
      }),
      toRowRepeatText({
        ...base,
        rule: { frequency: 'weekly', interval: 2, days: ['monday', 'thursday'] },
      }),
      toRowRepeatText({
        ...base,
        rule: { frequency: 'monthly', interval: 1, on: { type: 'day', day: 1 } },
      }),
      toRowRepeatText({
        ...base,
        rule: {
          frequency: 'monthly',
          interval: 3,
          on: { type: 'position', position: -1, day: 'thursday' },
        },
      }),
      toRowRepeatText({ ...base, rule: { frequency: 'yearly', interval: 1, month: 3, day: 9 } }),
      toRowRepeatText({
        type: 'completionDate',
        interval: 3,
        unit: 'weeks',
        ends: { type: 'never' },
      }),
      toRowRepeatText({ type: 'specificDates', dates: ['2026-12-21', '2026-12-30'] }),
    ];

    expect(texts).toEqual([
      'daily',
      'weekdays',
      'every 3 days, no weekends',
      'Mon, Thu',
      'every 2 wks, Mon, Thu',
      'monthly, 1st',
      'every 3 mos, last Thu',
      'yearly, Mar 9',
      '3 wks after done',
      'on 2 dates',
    ]);
  });

  it('says how the repeat ends, with the year only for another year, and nothing for a repeat without an end', () => {
    const rule = { frequency: 'daily' as const, interval: 1, skipWeekends: false };
    const texts = [
      toRowRepeatEndText({ ...base, rule }, '2026-12-21'),
      toRowRepeatEndText(
        { ...base, rule, ends: { type: 'afterCount', count: 3, completedCount: 1 } },
        '2026-12-21'
      ),
      toRowRepeatEndText(
        { ...base, rule, ends: { type: 'onDate', date: '2026-12-30' } },
        '2026-12-21'
      ),
      toRowRepeatEndText(
        { ...base, rule, ends: { type: 'onDate', date: '2027-12-31' } },
        '2026-12-21'
      ),
      toRowRepeatEndText({ type: 'specificDates', dates: ['2026-12-30'] }, '2026-12-21'),
    ];

    expect(texts).toEqual(['', '2 left', 'until Dec 30', 'until Dec 31 2027', '']);
  });
});
