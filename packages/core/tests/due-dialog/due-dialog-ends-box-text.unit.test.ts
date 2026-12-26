import { describe, expect, it } from 'vitest';

import { toEndsBoxText } from '../../src/due-dialog/due-dialog';

describe('repeat ends box text', () => {
  it('shows Endless for an endless repeat', () => {
    expect(toEndsBoxText({ choice: 'never', date: '', count: '' }, '2026-12-15', 0)).toBe(
      'Endless'
    );
  });

  it('shows the end date without the year in the same year', () => {
    const ends = { choice: 'onDate' as const, date: '2026-12-30', count: '' };

    expect(toEndsBoxText(ends, '2026-12-15', 0)).toBe('On Dec 30');
  });

  it('shows the end date with the year in another year', () => {
    const ends = { choice: 'onDate' as const, date: '2027-05-30', count: '' };

    expect(toEndsBoxText(ends, '2026-12-15', 0)).toBe('On May 30 2027');
  });

  it('shows the repeat count in times', () => {
    const ends = { choice: 'afterCount' as const, date: '', count: '10' };

    expect(toEndsBoxText(ends, '2026-12-15', 0)).toBe('After 10 times, 10 left');
  });

  it('shows one time for a repeat count of 1', () => {
    const ends = { choice: 'afterCount' as const, date: '', count: '1' };

    expect(toEndsBoxText(ends, '2026-12-15', 0)).toBe('After 1 time, 1 left');
  });

  it('shows the choice name while End by a date has no date yet', () => {
    const ends = { choice: 'onDate' as const, date: '', count: '' };

    expect(toEndsBoxText(ends, '2026-12-15', 0)).toBe('End by a date');
  });

  it('shows the choice name while End by a repeat count has no count yet', () => {
    const ends = { choice: 'afterCount' as const, date: '', count: '' };

    expect(toEndsBoxText(ends, '2026-12-15', 0)).toBe('End by a repeat count');
  });

  it('shows the choice name while the count is not above the completions', () => {
    const below = { choice: 'afterCount' as const, date: '', count: '1' };
    const equal = { choice: 'afterCount' as const, date: '', count: '3' };

    expect(toEndsBoxText(below, '2026-12-15', 3)).toBe('End by a repeat count');
    expect(toEndsBoxText(equal, '2026-12-15', 3)).toBe('End by a repeat count');
  });
});
