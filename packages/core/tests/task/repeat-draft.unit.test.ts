import { describe, expect, it } from 'vitest';

import { toRepeatDraft } from '../../src/task/repeat-draft.helpers';

describe('repeat draft of a saved repeat', () => {
  it('shows a saved preset as that preset and any other rule as custom', () => {
    const drafts = [
      toRepeatDraft({
        rule: { frequency: 'weekly', interval: 1, days: [] },
        basis: 'completionDate',
        startDate: '2026-06-01',
      }),
      toRepeatDraft({
        rule: { frequency: 'monthly', interval: 1, on: { position: -1, day: 'weekday' } },
        basis: 'dueDate',
        startDate: '2026-06-01',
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
        startDate: '2026-06-01',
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
        startDate: '2026-06-01',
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
        startDate: '',
      },
    ]);
  });
});
