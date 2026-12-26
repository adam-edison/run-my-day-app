import { describe, expect, it } from 'vitest';

import { toEndsBoxText } from '../../src/due-dialog/due-dialog';

describe('repeat ends box text', () => {
  it('shows Never for an endless repeat', () => {
    expect(toEndsBoxText({ choice: 'never', date: '', count: '' }, '2026-12-15')).toBe('Endless');
  });

  it('shows the end date without the year in the same year', () => {
    const ends = { choice: 'onDate' as const, date: '2026-12-30', count: '' };

    expect(toEndsBoxText(ends, '2026-12-15')).toBe('Ends Dec 30');
  });

  it('shows the end date with the year in another year', () => {
    const ends = { choice: 'onDate' as const, date: '2027-05-30', count: '' };

    expect(toEndsBoxText(ends, '2026-12-15')).toBe('Ends May 30 2027');
  });

  it('shows the repeat count in times', () => {
    const ends = { choice: 'afterCount' as const, date: '', count: '10' };

    expect(toEndsBoxText(ends, '2026-12-15')).toBe('Ends after 10 times');
  });

  it('shows one time for a repeat count of 1', () => {
    const ends = { choice: 'afterCount' as const, date: '', count: '1' };

    expect(toEndsBoxText(ends, '2026-12-15')).toBe('Ends after 1 time');
  });

  it('shows the choice name while End by a date has no date yet', () => {
    const ends = { choice: 'onDate' as const, date: '', count: '' };

    expect(toEndsBoxText(ends, '2026-12-15')).toBe('End by a date');
  });

  it('shows the choice name while End by a repeat count has no count yet', () => {
    const ends = { choice: 'afterCount' as const, date: '', count: '' };

    expect(toEndsBoxText(ends, '2026-12-15')).toBe('End by a repeat count');
  });
});
