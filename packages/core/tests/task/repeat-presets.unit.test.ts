import { describe, expect, it } from 'vitest';

import { toPresetChoices } from '../../src/task/task';

describe('repeat preset choices', () => {
  it('starts with no repeat, fills each preset in from a Monday due date, and ends with Custom', () => {
    const choices = toPresetChoices('2026-12-14');

    expect(choices).toEqual([
      { value: 'none', label: "Doesn't repeat" },
      { value: 'daily', label: 'Daily' },
      { value: 'weekly', label: 'Weekly on Monday' },
      { value: 'weekdays', label: 'Every weekday' },
      { value: 'monthly', label: 'Monthly on the 14th' },
      { value: 'yearly', label: 'Yearly on December 14' },
      { value: 'custom', label: 'Custom' },
    ]);
  });

  it('names the presets without a day while the due date is not a date', () => {
    const choices = toPresetChoices('2026-12');

    expect(choices.map(choice => choice.label)).toEqual([
      "Doesn't repeat",
      'Daily',
      'Weekly',
      'Every weekday',
      'Monthly',
      'Yearly',
      'Custom',
    ]);
  });
});
