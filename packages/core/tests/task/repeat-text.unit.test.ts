import { describe, expect, it } from 'vitest';

import { toRepeatText } from '../../src/task/repeat-text.helpers';

describe('repeat text', () => {
  it('names the presets', () => {
    const texts = [
      toRepeatText({
        type: 'rule',
        rule: { frequency: 'daily', interval: 1 },
        basis: 'dueDate',
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      }),
      toRepeatText({
        type: 'rule',
        rule: {
          frequency: 'weekly',
          interval: 1,
          days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
        },
        basis: 'dueDate',
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      }),
      toRepeatText({
        type: 'rule',
        rule: { frequency: 'weekly', interval: 1, days: [] },
        basis: 'dueDate',
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      }),
      toRepeatText({
        type: 'rule',
        rule: { frequency: 'monthly', interval: 1, on: null },
        basis: 'dueDate',
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      }),
      toRepeatText({
        type: 'rule',
        rule: { frequency: 'yearly', interval: 1 },
        basis: 'dueDate',
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      }),
    ];

    expect(texts).toEqual([
      'Daily · by due date',
      'Every weekday · by due date',
      'Weekly · by due date',
      'Monthly · by due date',
      'Yearly · by due date',
    ]);
  });

  it('names an interval, chosen days, and the completion date', () => {
    const texts = [
      toRepeatText({
        type: 'rule',
        rule: { frequency: 'daily', interval: 7 },
        basis: 'completionDate',
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      }),
      toRepeatText({
        type: 'rule',
        rule: { frequency: 'weekly', interval: 1, days: ['monday', 'wednesday', 'friday'] },
        basis: 'dueDate',
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      }),
      toRepeatText({
        type: 'rule',
        rule: { frequency: 'weekly', interval: 2, days: ['tuesday'] },
        basis: 'dueDate',
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      }),
    ];

    expect(texts).toEqual([
      'Every 7 days · by completion date',
      'Weekly on Mon, Wed, Fri · by due date',
      'Every 2 weeks on Tue · by due date',
    ]);
  });

  it('names calendar-style monthly patterns', () => {
    const texts = [
      toRepeatText({
        type: 'rule',
        rule: { frequency: 'monthly', interval: 1, on: { position: 2, day: 'tuesday' } },
        basis: 'dueDate',
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      }),
      toRepeatText({
        type: 'rule',
        rule: { frequency: 'monthly', interval: 1, on: { position: -1, day: 'weekday' } },
        basis: 'dueDate',
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      }),
      toRepeatText({
        type: 'rule',
        rule: { frequency: 'monthly', interval: 3, on: { position: 1, day: 'day' } },
        basis: 'dueDate',
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      }),
    ];

    expect(texts).toEqual([
      'Monthly on the 2nd Tue · by due date',
      'Monthly on the last weekday · by due date',
      'Every 3 months on the 1st day · by due date',
    ]);
  });
});
