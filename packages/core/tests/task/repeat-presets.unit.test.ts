import { describe, expect, it } from 'vitest';

import { toPresetChoices } from '../../src/task/task';

describe('repeat preset choices', () => {
  it('fills each preset in from a Monday due date', () => {
    const choices = toPresetChoices({ preset: 'none', dueDate: '2026-12-14', repeat: null });

    expect(choices).toEqual([
      { value: 'daily', label: 'Daily' },
      { value: 'weekly', label: 'Weekly on Monday' },
      { value: 'weekdays', label: 'Every weekday' },
      { value: 'monthly', label: 'Monthly on the 14th' },
      { value: 'yearly', label: 'Yearly on December 14' },
    ]);
  });

  it('names the presets without a day while the due date is not a date', () => {
    const choices = toPresetChoices({ preset: 'none', dueDate: '2026-12', repeat: null });

    expect(choices.map(choice => choice.label)).toEqual([
      'Daily',
      'Weekly',
      'Every weekday',
      'Monthly',
      'Yearly',
    ]);
  });

  it('adds the current repeat as the last choice when it matches no preset', () => {
    const repeat = {
      type: 'dueDates' as const,
      rule: { frequency: 'monthly' as const, interval: 12, on: { type: 'day' as const, day: 31 } },
      ends: { type: 'never' as const },
    };

    const choices = toPresetChoices({ preset: 'custom', dueDate: '2027-03-31', repeat });

    expect(choices.at(-1)).toEqual({ value: 'custom', label: 'Every 12 months on the 31st' });
  });
});
