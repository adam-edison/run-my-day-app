import { describe, expect, it } from 'vitest';

import { toNextDueText } from '../../src/task/due-text.helpers';

describe('next due text', () => {
  it('writes "Today, Dec 15" for a next due date of today', () => {
    const text = toNextDueText({
      due: { date: '2026-12-15', time: null, isOptional: false },
      calendarToday: '2026-12-15',
    });

    expect(text).toBe('Today, Dec 15');
  });

  it('writes "Tomorrow, Dec 16" for a next due date of tomorrow', () => {
    const text = toNextDueText({
      due: { date: '2026-12-16', time: null, isOptional: false },
      calendarToday: '2026-12-15',
    });

    expect(text).toBe('Tomorrow, Dec 16');
  });

  it('writes the short weekday, as in "Tue, Dec 22", for a next due date a week away', () => {
    const text = toNextDueText({
      due: { date: '2026-12-22', time: null, isOptional: false },
      calendarToday: '2026-12-15',
    });

    expect(text).toBe('Tue, Dec 22');
  });

  it('writes the short weekday for a next due date that is still overdue', () => {
    const text = toNextDueText({
      due: { date: '2026-12-09', time: null, isOptional: false },
      calendarToday: '2026-12-15',
    });

    expect(text).toBe('Wed, Dec 9');
  });

  it('adds the year, as in "Fri, Jan 15 2027", when the next due date is not this year', () => {
    const text = toNextDueText({
      due: { date: '2027-01-15', time: null, isOptional: false },
      calendarToday: '2026-12-15',
    });

    expect(text).toBe('Fri, Jan 15 2027');
  });

  it('adds the due time after the date', () => {
    const text = toNextDueText({
      due: { date: '2026-12-16', time: '09:30', isOptional: false },
      calendarToday: '2026-12-15',
    });

    expect(text).toBe('Tomorrow, Dec 16 09:30');
  });
});
