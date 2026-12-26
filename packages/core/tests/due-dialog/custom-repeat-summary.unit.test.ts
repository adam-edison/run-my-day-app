import { describe, expect, it } from 'vitest';

import { toCustomSummaryText } from '../../src/due-dialog/due-dialog';

describe('summary line of the custom repeat page', () => {
  it('names the chosen days of a weekly repeat with short names', () => {
    const summary = toCustomSummaryText(
      {
        type: 'dueDates',
        interval: '1',
        unit: 'weeks',
        skipWeekends: false,
        days: ['monday', 'wednesday', 'friday'],
        monthlyOn: 'day',
        dates: [],
      },
      '2026-12-23'
    );

    expect(summary).toBe('Weekly on Mon, Wed, Fri');
  });

  it('is empty while a weekly repeat has no chosen day', () => {
    const summary = toCustomSummaryText(
      {
        type: 'dueDates',
        interval: '1',
        unit: 'weeks',
        skipWeekends: false,
        days: [],
        monthlyOn: 'day',
        dates: [],
      },
      '2026-12-23'
    );

    expect(summary).toBe('');
  });
});
