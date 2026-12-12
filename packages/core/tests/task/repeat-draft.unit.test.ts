import { describe, expect, it } from 'vitest';

import { toRepeatDraft } from '../../src/task/repeat-draft.helpers';

describe('repeat draft of a saved repeat', () => {
  it('shows a saved preset as that preset and any other rule as custom', () => {
    const drafts = [
      toRepeatDraft({
        type: 'rule',
        rule: { frequency: 'weekly', interval: 1, days: [] },
        basis: 'completionDate',
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      }),
      toRepeatDraft({
        type: 'rule',
        rule: { frequency: 'monthly', interval: 1, on: { position: -1, day: 'weekday' } },
        basis: 'dueDate',
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      }),
      toRepeatDraft(null),
    ];

    expect(drafts).toEqual([
      {
        preset: 'weekly',
        interval: '1',
        frequency: 'weekly',
        days: [],
        monthlyOn: 'dueDay',
        position: 1,
        positionDay: 'monday',
        basis: 'completionDate',
        dates: '',
        ifMissed: 'stayOverdue',
        ends: 'never',
        endDate: '',
        endRepeats: '',
      },
      {
        preset: 'custom',
        interval: '1',
        frequency: 'monthly',
        days: [],
        monthlyOn: 'position',
        position: -1,
        positionDay: 'weekday',
        basis: 'dueDate',
        dates: '',
        ifMissed: 'stayOverdue',
        ends: 'never',
        endDate: '',
        endRepeats: '',
      },
      {
        preset: 'none',
        interval: '1',
        frequency: 'daily',
        days: [],
        monthlyOn: 'dueDay',
        position: 1,
        positionDay: 'monday',
        basis: 'dueDate',
        dates: '',
        ifMissed: 'stayOverdue',
        ends: 'never',
        endDate: '',
        endRepeats: '',
      },
    ]);
  });
  it('shows saved repeat dates as text and a saved end as its type and value', () => {
    const drafts = [
      toRepeatDraft({
        type: 'dates',
        dates: ['2026-03-03', '2026-04-19', '2026-06-02'],
        ifMissed: 'oweAll',
      }),
      toRepeatDraft({
        type: 'rule',
        rule: { frequency: 'daily', interval: 1 },
        basis: 'dueDate',
        ifMissed: 'moveOn',
        ends: { type: 'afterRepeats', repeats: 10 },
      }),
    ];

    expect(drafts).toMatchObject([
      { preset: 'dates', dates: '2026-03-03, 2026-04-19, 2026-06-02', ifMissed: 'oweAll' },
      { preset: 'daily', ifMissed: 'moveOn', ends: 'afterRepeats', endDate: '', endRepeats: '10' },
    ]);
  });
});
