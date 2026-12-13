import { describe, expect, it } from 'vitest';

import { parseTaskChanges } from '../../src/task-editor/task-changes.helpers';
import { emptyRepeatDraft } from '../../src/task/repeat-draft.helpers';

describe('repeat presets in the task editor', () => {
  it('fills daily, weekly, every weekday, monthly, and yearly from the due date Thursday, December 17', () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const presets = ['daily', 'weekly', 'weekdays', 'monthly', 'yearly'] as const;

    const repeats = presets.map(preset => {
      const changes = parseTaskChanges({
        title: 'Water plants',
        status: 'ready',
        steps: [{ key: stepId, title: 'Water', estimateSeconds: 300, status: 'ready' }],
        due: { date: '2026-12-17', time: '' },
        repeat: { ...emptyRepeatDraft, preset },
      });
      return changes.data?.repeat;
    });

    expect(repeats).toEqual([
      {
        type: 'dueDates',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
      {
        type: 'dueDates',
        rule: { frequency: 'weekly', interval: 1, days: ['thursday'] },
        ends: { type: 'never' },
      },
      {
        type: 'dueDates',
        rule: {
          frequency: 'weekly',
          interval: 1,
          days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
        },
        ends: { type: 'never' },
      },
      {
        type: 'dueDates',
        rule: { frequency: 'monthly', interval: 1, on: { type: 'day', day: 17 } },
        ends: { type: 'never' },
      },
      {
        type: 'dueDates',
        rule: { frequency: 'yearly', interval: 1, month: 12, day: 17 },
        ends: { type: 'never' },
      },
    ]);
  });
});
