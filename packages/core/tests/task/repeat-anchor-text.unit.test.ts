import { describe, expect, it } from 'vitest';

import { emptyRepeatDraft } from '../../src/task/repeat-draft.helpers';
import { toPresetLabel } from '../../src/task/repeat-text.helpers';

describe('repeat preset labels', () => {
  it('names the day of the due date for each preset that is not chosen yet', () => {
    const repeat = { ...emptyRepeatDraft, preset: 'none' as const };

    const labels = ['none', 'daily', 'weekdays', 'weekly', 'monthly', 'yearly', 'custom'].map(
      preset => toPresetLabel(preset, repeat, '2026-12-17')
    );

    expect(labels).toEqual([
      '',
      'Daily',
      'Every weekday',
      'Weekly on Thursday',
      'Monthly on the 17th',
      'Yearly on December 17',
      '',
    ]);
  });

  it('names the start date for the chosen preset after the due date moved', () => {
    const repeat = { ...emptyRepeatDraft, preset: 'weekly' as const, startDate: '2026-12-17' };

    const labels = [
      toPresetLabel('weekly', repeat, '2026-12-14'),
      toPresetLabel('monthly', repeat, '2026-12-14'),
    ];

    expect(labels).toEqual(['Weekly on Thursday', 'Monthly on the 14th']);
  });

  it('gives no label without a due date', () => {
    const repeat = { ...emptyRepeatDraft, preset: 'none' as const };

    const label = toPresetLabel('weekly', repeat, '');

    expect(label).toBe('');
  });
});
