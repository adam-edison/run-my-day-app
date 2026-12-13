import { describe, expect, it } from 'vitest';

import { emptyRepeatDraft, toRepeatDraft } from '../../src/task/repeat-draft.helpers';
import { parseTaskChanges } from '../../src/task-editor/task-changes.helpers';

describe('repeat draft of a saved repeat', () => {
  it('shows a saved preset as that preset and any other rule as custom, due Monday, June 1', () => {
    const drafts = [
      toRepeatDraft(
        {
          type: 'dueDates',
          rule: { frequency: 'weekly', interval: 1, days: ['monday'] },
          ends: { type: 'never' },
        },
        '2026-06-01'
      ),
      toRepeatDraft(
        {
          type: 'dueDates',
          rule: { frequency: 'weekly', interval: 1, days: ['tuesday'] },
          ends: { type: 'never' },
        },
        '2026-06-01'
      ),
      toRepeatDraft(null, '2026-06-01'),
    ];

    expect(drafts).toEqual([
      { ...emptyRepeatDraft, preset: 'weekly', unit: 'weeks', days: ['monday'] },
      { ...emptyRepeatDraft, preset: 'custom', unit: 'weeks', days: ['tuesday'] },
      emptyRepeatDraft,
    ]);
  });

  it('shows a saved daily repeat as Daily whatever order its rule fields were stored in', () => {
    const draft = toRepeatDraft(
      {
        type: 'dueDates',
        rule: { skipWeekends: false, interval: 1, frequency: 'daily' },
        ends: { type: 'never' },
      },
      '2026-06-01'
    );

    expect(draft.preset).toBe('daily');
  });

  it('fills the settings of a repeat by completion date ending after 3 times, and of specific dates', () => {
    const drafts = [
      toRepeatDraft(
        {
          type: 'completionDate',
          interval: 6,
          unit: 'weeks',
          ends: { type: 'afterCount', count: 3 },
        },
        '2026-06-01'
      ),
      toRepeatDraft({ type: 'specificDates', dates: ['2026-06-01', '2026-07-04'] }, '2026-06-01'),
    ];

    expect(drafts).toEqual([
      {
        ...emptyRepeatDraft,
        preset: 'custom',
        type: 'completionDate',
        interval: '6',
        unit: 'weeks',
        ends: 'afterCount',
        endCount: '3',
      },
      {
        ...emptyRepeatDraft,
        preset: 'custom',
        type: 'specificDates',
        dates: ['2026-06-01', '2026-07-04'],
      },
    ]);
  });

  it('saves the same repeat again from its draft', () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const repeat = {
      type: 'dueDates' as const,
      rule: {
        frequency: 'monthly' as const,
        interval: 2,
        on: { type: 'position' as const, position: -1 as const, day: 'thursday' as const },
      },
      ends: { type: 'onDate' as const, date: '2027-06-30' },
    };

    const parsed = parseTaskChanges({
      title: 'Book club',
      status: 'ready',
      steps: [
        {
          key: stepId,
          title: 'Read',
          estimateSeconds: 3600,
          status: 'ready',
        },
      ],
      due: { date: '2026-12-31', time: '' },
      repeat: toRepeatDraft(repeat, '2026-12-31'),
    });

    expect(parsed.data?.repeat).toEqual(repeat);
  });
});
