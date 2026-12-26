import { describe, expect, it } from 'vitest';

import { isDaysAheadAllowed, toDaysAhead } from '../../src/calendar/calendar-read-ahead.helpers';

describe('number of days ahead', () => {
  it.each([
    { text: '2', daysAhead: 2 },
    { text: '90', daysAhead: 90 },
    { text: ' 30 ', daysAhead: 30 },
  ])('accepts "$text"', ({ text, daysAhead }) => {
    const typed = toDaysAhead(text);

    expect(typed).toBe(daysAhead);
    expect(isDaysAheadAllowed(typed)).toBe(true);
  });

  it.each(['1', '91', '2.5', '', '1e1'])('refuses "%s"', text => {
    const typed = toDaysAhead(text);

    expect(isDaysAheadAllowed(typed)).toBe(false);
  });
});
