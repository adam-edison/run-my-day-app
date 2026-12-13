import { describe, expect, it } from 'vitest';

import { emptyRepeatDraft } from '../../src/task/repeat-draft.helpers';
import { toPresetAnchorText, toRepeatText } from '../../src/task/repeat-text.helpers';

describe('repeat anchor text', () => {
  it('names the day of the due date for each preset that is not chosen yet', () => {
    const repeat = { ...emptyRepeatDraft, preset: 'none' as const };

    const texts = ['none', 'daily', 'weekdays', 'weekly', 'monthly', 'yearly', 'custom'].map(
      preset => toPresetAnchorText(preset, repeat, '2026-12-17')
    );

    expect(texts).toEqual(['', '', '', ' on Thursday', ' on the 17th', ' on December 17', '']);
  });

  it('names the start date for the chosen preset after the due date moved', () => {
    const repeat = { ...emptyRepeatDraft, preset: 'weekly' as const, startDate: '2026-12-17' };

    const texts = [
      toPresetAnchorText('weekly', repeat, '2026-12-14'),
      toPresetAnchorText('monthly', repeat, '2026-12-14'),
    ];

    expect(texts).toEqual([' on Thursday', ' on the 14th']);
  });

  it('names no day by completion date or without a due date', () => {
    const repeat = { ...emptyRepeatDraft, preset: 'weekly' as const };

    const texts = [
      toPresetAnchorText('weekly', { ...repeat, basis: 'completionDate' }, '2026-12-17'),
      toPresetAnchorText('weekly', repeat, ''),
      toRepeatText({
        rule: { frequency: 'weekly', interval: 1, days: [] },
        basis: 'completionDate',
        startDate: '2026-12-17',
      }),
    ];

    expect(texts).toEqual(['', '', 'weekly, by completion date']);
  });

  it('writes ordinals for the 1st, 2nd, 3rd, 11th, 22nd, and 31st', () => {
    const repeat = { ...emptyRepeatDraft, preset: 'none' as const };

    const texts = [
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
      '2027-01-11',
      '2027-01-22',
      '2027-01-31',
    ].map(dueDate => toPresetAnchorText('monthly', repeat, dueDate));

    expect(texts).toEqual([
      ' on the 1st',
      ' on the 2nd',
      ' on the 3rd',
      ' on the 11th',
      ' on the 22nd',
      ' on the 31st',
    ]);
  });
});
