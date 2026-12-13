import { describe, expect, it } from 'vitest';

import { toMonthlyOnChoices } from '../../src/task/repeat-pattern.helpers';
import { toMonthlyOnLabel, toPresetLabel } from '../../src/task/repeat-text.helpers';

describe('repeat preset labels', () => {
  it('names the day each preset takes from the due date Thursday, December 17', () => {
    const presets = ['daily', 'weekly', 'weekdays', 'monthly', 'yearly', 'custom', 'none'];

    const labels = presets.map(preset => toPresetLabel(preset, '2026-12-17'));

    expect(labels).toEqual([
      'Daily',
      'Weekly on Thursday',
      'Every weekday',
      'Monthly on the 17th',
      'Yearly on December 17',
      '',
      '',
    ]);
  });

  it('gives no label for a due date that is not a whole date yet', () => {
    expect(toPresetLabel('weekly', '2026-12-1')).toBe('');
  });
});

describe('monthly choices', () => {
  it('offers the day, the 3rd Thursday, and the last day for Thursday, December 17', () => {
    const choices = toMonthlyOnChoices('2026-12-17');

    const labels = choices.map(choice => toMonthlyOnLabel(choice, '2026-12-17'));

    expect(choices).toEqual(['day', 'position', 'lastDay']);
    expect(labels).toEqual(['On the 17th', 'On the 3rd Thursday', 'On the last day']);
  });

  it('offers the day, the last Thursday, and the last day for Thursday, December 31', () => {
    const choices = toMonthlyOnChoices('2026-12-31');

    const labels = choices.map(choice => toMonthlyOnLabel(choice, '2026-12-31'));

    expect(choices).toEqual(['day', 'lastPosition', 'lastDay']);
    expect(labels).toEqual(['On the 31st', 'On the last Thursday', 'On the last day']);
  });

  it('offers both the 4th and the last Tuesday for Tuesday, November 24, in a 30-day month', () => {
    const choices = toMonthlyOnChoices('2026-11-24');

    const labels = choices.map(choice => toMonthlyOnLabel(choice, '2026-11-24'));

    expect(labels).toEqual([
      'On the 24th',
      'On the 4th Tuesday',
      'On the last Tuesday',
      'On the last day',
    ]);
  });
});
