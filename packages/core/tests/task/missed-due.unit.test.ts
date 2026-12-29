import { describe, expect, it } from 'vitest';

import { toMissedDue, toMissedSetting, toMissedText } from '../../src/task/missed-due.helpers';

describe('the setting for a missed due date', () => {
  it('offers three choices for a repeat by due dates, and two for each other kind of task', () => {
    const missed = { isOptional: false, ifMissed: 'oweAll' as const };
    const settings = (['dueDates', 'specificDates', 'completionDate', 'oneTime'] as const).map(
      kind => toMissedSetting({ kind, ...missed })
    );

    expect(
      settings.map(({ label, chosen, choices }) => [
        label,
        chosen.label,
        choices.map(choice => choice.label),
      ])
    ).toEqual([
      ['If you miss one', 'Keep them all', ['Keep them all', 'Keep just one', 'Skip it']],
      ['If you miss one', 'Keep them all', ['Keep them all', 'Skip it']],
      ['If you miss it', 'Keep it overdue', ['Keep it overdue', 'Move it to the next day']],
      ['If you miss it', 'Keep it overdue', ['Keep it overdue', 'Move it to the next day']],
    ]);
  });

  it('shows the closest choice of each kind of task for "Keep just one" and for "Skip it"', () => {
    const kinds = ['dueDates', 'specificDates', 'completionDate', 'oneTime'] as const;
    const keepOne = { isOptional: false, ifMissed: 'stayOverdue' as const };
    const skip = { isOptional: true, ifMissed: 'oweAll' as const };

    expect(kinds.map(kind => toMissedSetting({ kind, ...keepOne }).chosen.label)).toEqual([
      'Keep just one',
      'Keep them all',
      'Keep it overdue',
      'Keep it overdue',
    ]);
    expect(kinds.map(kind => toMissedSetting({ kind, ...skip }).chosen.label)).toEqual([
      'Skip it',
      'Skip it',
      'Move it to the next day',
      'Move it to the next day',
    ]);
  });

  it('shows "Skip it" for a task saved as optional with "Stay overdue"', () => {
    const setting = toMissedSetting({
      kind: 'dueDates',
      isOptional: true,
      ifMissed: 'stayOverdue',
    });

    expect(setting.chosen.label).toBe('Skip it');
  });

  it('turns each choice into the saved due date and repeat, and keeps the repeat for "Skip it" and "Move it to the next day"', () => {
    const current = { isOptional: true, ifMissed: 'stayOverdue' as const };

    expect(toMissedDue('keepAll', current)).toEqual({ isOptional: false, ifMissed: 'oweAll' });
    expect(toMissedDue('keepOne', { isOptional: true, ifMissed: 'oweAll' })).toEqual({
      isOptional: false,
      ifMissed: 'stayOverdue',
    });
    expect(toMissedDue('keepOverdue', current)).toEqual({ isOptional: false, ifMissed: 'oweAll' });
    expect(toMissedDue('skip', { ...current, isOptional: false })).toEqual(current);
    expect(toMissedDue('moveToNextDay', { ...current, isOptional: false })).toEqual(current);
  });

  it('has a text for every choice, also for the usual ones', () => {
    const daily = {
      type: 'dueDates' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ifMissed: 'oweAll' as const,
      ends: { type: 'never' as const },
    };

    expect(toMissedText(false, daily)).toBe('Keep them all');
    expect(toMissedText(false, { ...daily, ifMissed: 'stayOverdue' })).toBe('Keep just one');
    expect(toMissedText(true, daily)).toBe('Skip it');
    expect(toMissedText(false, { type: 'specificDates', dates: ['2026-12-18'] })).toBe(
      'Keep them all'
    );
    expect(toMissedText(true, { type: 'specificDates', dates: ['2026-12-18'] })).toBe('Skip it');
    expect(toMissedText(false, null)).toBe('Keep it overdue');
    expect(toMissedText(true, null)).toBe('Move it to the next day');
  });
});
