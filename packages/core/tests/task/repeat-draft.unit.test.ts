import { describe, expect, it } from 'vitest';

import { toRepeatDraft } from '../../src/task/repeat-draft.helpers';

describe('repeat draft of a saved repeat', () => {
  it('shows a saved preset as that preset and any other rule as custom', () => {
    const drafts = [
      toRepeatDraft({
        rule: { frequency: 'weekly', interval: 1, days: ['monday'] },
        startDate: '2026-06-01',
      }),
      toRepeatDraft({
        rule: { frequency: 'weekly', interval: 1, days: ['tuesday'] },
        startDate: '2026-06-01',
      }),
      toRepeatDraft({
        rule: {
          frequency: 'monthly',
          interval: 1,
          on: { type: 'position', position: -1, day: 'weekday' },
        },
        startDate: '2026-06-01',
      }),
      toRepeatDraft(null),
    ];

    expect(drafts).toEqual([
      {
        preset: 'weekly',
        interval: '1',
        unit: 'weeks',
        days: ['monday'],
        monthlyOn: 'day',
        dayOfMonth: 1,
        month: 1,
        position: 1,
        positionDay: 'monday',
        startDate: '2026-06-01',
      },
      {
        preset: 'custom',
        interval: '1',
        unit: 'weeks',
        days: ['tuesday'],
        monthlyOn: 'day',
        dayOfMonth: 1,
        month: 1,
        position: 1,
        positionDay: 'monday',
        startDate: '2026-06-01',
      },
      {
        preset: 'custom',
        interval: '1',
        unit: 'months',
        days: [],
        monthlyOn: 'position',
        dayOfMonth: 1,
        month: 1,
        position: -1,
        positionDay: 'weekday',
        startDate: '2026-06-01',
      },
      {
        preset: 'none',
        interval: '1',
        unit: 'weeks',
        days: [],
        monthlyOn: 'day',
        dayOfMonth: 1,
        month: 1,
        position: 1,
        positionDay: 'monday',
        startDate: '',
      },
    ]);
  });

  it('shows a saved repeat after completion with its unit', () => {
    const draft = toRepeatDraft({
      rule: { frequency: 'afterCompletion', interval: 7, unit: 'days' },
      startDate: '2026-06-01',
    });

    expect(draft).toEqual({
      preset: 'custom',
      interval: '7',
      unit: 'daysAfterCompletion',
      days: [],
      monthlyOn: 'day',
      dayOfMonth: 1,
      month: 1,
      position: 1,
      positionDay: 'monday',
      startDate: '2026-06-01',
    });
  });
});
