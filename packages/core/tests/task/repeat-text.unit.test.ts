import { describe, expect, it } from 'vitest';

import { toRepeatText } from '../../src/task/repeat-text.helpers';

describe('repeat text', () => {
  it('names daily, every weekday, and chosen days of the week', () => {
    const texts = [
      toRepeatText({
        rule: {
          frequency: 'weekly',
          interval: 1,
          days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
        },
      }),
      toRepeatText({
        rule: {
          frequency: 'weekly',
          interval: 1,
          days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
        },
      }),
      toRepeatText({ rule: { frequency: 'weekly', interval: 1, days: ['thursday'] } }),
      toRepeatText({
        rule: { frequency: 'weekly', interval: 1, days: ['monday', 'wednesday', 'friday'] },
      }),
      toRepeatText({ rule: { frequency: 'weekly', interval: 2, days: ['tuesday'] } }),
    ];

    expect(texts).toEqual([
      'daily',
      'every weekday',
      'weekly on Thursday',
      'weekly on Monday, Wednesday, and Friday',
      'every 2 weeks on Tuesday',
    ]);
  });

  it('names a day of the month, the last day, and a set position', () => {
    const texts = [
      toRepeatText({ rule: { frequency: 'monthly', interval: 1, on: { type: 'day', day: 17 } } }),
      toRepeatText({ rule: { frequency: 'monthly', interval: 1, on: { type: 'lastDay' } } }),
      toRepeatText({
        rule: {
          frequency: 'monthly',
          interval: 1,
          on: { type: 'position', position: 2, day: 'tuesday' },
        },
      }),
      toRepeatText({
        rule: {
          frequency: 'monthly',
          interval: 3,
          on: { type: 'position', position: -1, day: 'weekday' },
        },
      }),
    ];

    expect(texts).toEqual([
      'monthly on the 17th',
      'monthly on the last day',
      'monthly on the 2nd Tuesday',
      'every 3 months on the last weekday',
    ]);
  });

  it('names a yearly date and a repeat after completion', () => {
    const texts = [
      toRepeatText({ rule: { frequency: 'yearly', interval: 1, month: 12, day: 17 } }),
      toRepeatText({ rule: { frequency: 'afterCompletion', interval: 7, unit: 'days' } }),
      toRepeatText({ rule: { frequency: 'afterCompletion', interval: 1, unit: 'months' } }),
    ];

    expect(texts).toEqual([
      'yearly on December 17',
      '7 days after completion',
      '1 month after completion',
    ]);
  });

  it('writes ordinals for the 1st, 2nd, 3rd, 11th, 22nd, and 31st', () => {
    const texts = [1, 2, 3, 11, 22, 31].map(day =>
      toRepeatText({ rule: { frequency: 'monthly', interval: 1, on: { type: 'day', day } } })
    );

    expect(texts).toEqual([
      'monthly on the 1st',
      'monthly on the 2nd',
      'monthly on the 3rd',
      'monthly on the 11th',
      'monthly on the 22nd',
      'monthly on the 31st',
    ]);
  });
});
