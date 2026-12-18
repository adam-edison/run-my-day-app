import { describe, expect, it } from 'vitest';

import { toDueChipText } from '../../src/task/due-text.helpers';

describe('the date on the quick add Date chip', () => {
  it('shows Today with the time for a task due today', () => {
    const due = { date: '2026-12-15', time: '12:00', isOptional: false };

    expect(toDueChipText({ due, calendarToday: '2026-12-15' })).toBe('Today 12:00');
  });

  it('shows the short day name for tomorrow and the rest of the week', () => {
    const tomorrow = { date: '2026-12-16', time: null, isOptional: false };
    const friday = { date: '2026-12-18', time: '12:00', isOptional: false };

    expect(toDueChipText({ due: tomorrow, calendarToday: '2026-12-15' })).toBe('Wed');
    expect(toDueChipText({ due: friday, calendarToday: '2026-12-15' })).toBe('Fri 12:00');
  });

  it('shows the month and day with the time later this year', () => {
    const due = { date: '2026-12-28', time: '09:30', isOptional: false };

    expect(toDueChipText({ due, calendarToday: '2026-12-15' })).toBe('Dec 28 09:30');
  });

  it('shows the year and leaves out the time in another year', () => {
    const due = { date: '2027-12-18', time: '12:00', isOptional: false };

    expect(toDueChipText({ due, calendarToday: '2026-12-15' })).toBe('Dec 18 2027');
  });
});
