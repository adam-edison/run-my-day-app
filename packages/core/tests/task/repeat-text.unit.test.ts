import { describe, expect, it } from 'vitest';

import { toRepeatText } from '../../src/task/repeat-text.helpers';

describe('repeat text', () => {
  it('names the presets with the day of their start date', () => {
    const texts = [
      toRepeatText({
        rule: { frequency: 'daily', interval: 1 },
        basis: 'dueDate',
        startDate: '2026-06-01',
      }),
      toRepeatText({
        rule: {
          frequency: 'weekly',
          interval: 1,
          days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
        },
        basis: 'dueDate',
        startDate: '2026-06-01',
      }),
      toRepeatText({
        rule: { frequency: 'weekly', interval: 1, days: [] },
        basis: 'dueDate',
        startDate: '2026-06-01',
      }),
      toRepeatText({
        rule: { frequency: 'monthly', interval: 1, on: null },
        basis: 'dueDate',
        startDate: '2026-06-01',
      }),
      toRepeatText({
        rule: { frequency: 'yearly', interval: 1 },
        basis: 'dueDate',
        startDate: '2026-06-01',
      }),
    ];

    expect(texts).toEqual([
      'daily, by due date',
      'every weekday, by due date',
      'weekly on Monday, by due date',
      'monthly on the 1st, by due date',
      'yearly on June 1, by due date',
    ]);
  });

  it('names an interval, chosen days, and the completion date', () => {
    const texts = [
      toRepeatText({
        rule: { frequency: 'daily', interval: 7 },
        basis: 'completionDate',
        startDate: '2026-06-01',
      }),
      toRepeatText({
        rule: { frequency: 'weekly', interval: 1, days: ['monday', 'wednesday', 'friday'] },
        basis: 'dueDate',
        startDate: '2026-06-01',
      }),
      toRepeatText({
        rule: { frequency: 'weekly', interval: 2, days: ['tuesday'] },
        basis: 'dueDate',
        startDate: '2026-06-01',
      }),
    ];

    expect(texts).toEqual([
      'every 7 days, by completion date',
      'weekly on Monday, Wednesday, and Friday, by due date',
      'every 2 weeks on Tuesday, by due date',
    ]);
  });

  it('names calendar-style monthly patterns', () => {
    const texts = [
      toRepeatText({
        rule: { frequency: 'monthly', interval: 1, on: { position: 2, day: 'tuesday' } },
        basis: 'dueDate',
        startDate: '2026-06-01',
      }),
      toRepeatText({
        rule: { frequency: 'monthly', interval: 1, on: { position: -1, day: 'weekday' } },
        basis: 'dueDate',
        startDate: '2026-06-01',
      }),
      toRepeatText({
        rule: { frequency: 'monthly', interval: 3, on: { position: 1, day: 'day' } },
        basis: 'dueDate',
        startDate: '2026-06-01',
      }),
    ];

    expect(texts).toEqual([
      'monthly on the 2nd Tuesday, by due date',
      'monthly on the last weekday, by due date',
      'every 3 months on the 1st day, by due date',
    ]);
  });
});
