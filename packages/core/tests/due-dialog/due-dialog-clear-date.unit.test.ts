import { describe, expect, it } from 'vitest';

import { isEndsShown, toShownPreset } from '../../src/due-dialog/due-dialog';
import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('clearing the date in the due date dialog', () => {
  it('sets no due date, no due time, and no repeat after the date is cleared', () => {
    const { actor, effects } = startDueDialog();
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'onDate' as const, date: '2026-12-31' },
    };

    actor.send({
      type: 'opened',
      due: { date: '2026-12-16', time: '09:30', isOptional: false },
      repeat,
      today: '2026-12-16',
    });
    actor.send({ type: 'dateCleared' });
    actor.send({ type: 'setPressed', repeat, today: '2026-12-16', firstDayOfWeek: 'monday' });

    expect(actor.getSnapshot().value).toBe('closed');
    expect(effects.setDue).toHaveBeenCalledWith({ date: '', time: '', isOptional: false }, null);
  });

  it('empties the date and the time, and shows no repeat and no end', () => {
    const { actor } = startDueDialog();
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'onDate' as const, date: '2026-12-31' },
    };

    actor.send({
      type: 'opened',
      due: { date: '2026-12-16', time: '09:30', isOptional: false },
      repeat,
      today: '2026-12-16',
    });
    actor.send({ type: 'dateCleared' });
    const { context } = actor.getSnapshot();

    expect([context.draft, context.timeDraft]).toEqual(['', '']);
    expect(toShownPreset(context)).toBe('none');
    expect(isEndsShown(context)).toBe(false);
  });

  it('starts a repeat chosen after the clear with no end', () => {
    const { actor, effects } = startDueDialog();
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'onDate' as const, date: '2026-12-31' },
    };

    actor.send({
      type: 'opened',
      due: { date: '2026-12-16', time: '', isOptional: false },
      repeat,
      today: '2026-12-16',
    });
    actor.send({ type: 'dateCleared' });
    actor.send({ type: 'draftChanged', draft: '2026-12-17' });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'setPressed', repeat, today: '2026-12-16', firstDayOfWeek: 'monday' });

    expect(effects.setDue).toHaveBeenCalledWith(
      { date: '2026-12-17', time: '', isOptional: false },
      {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      }
    );
  });

  it('refuses a date emptied by typing on a repeating task and keeps the repeat', () => {
    const { actor, effects } = startDueDialog();
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'weekly' as const, interval: 1, days: ['wednesday' as const] },
      ends: { type: 'never' as const },
    };

    actor.send({
      type: 'opened',
      due: { date: '2026-12-16', time: '', isOptional: false },
      repeat,
      today: '2026-12-16',
    });
    actor.send({ type: 'draftChanged', draft: '' });
    actor.send({ type: 'setPressed', repeat, today: '2026-12-16', firstDayOfWeek: 'monday' });
    const snapshot = actor.getSnapshot();

    expect(snapshot.matches('open')).toBe(true);
    expect(snapshot.context.error).toBe(
      'A repeating task needs a due date. Enter a date, or remove the repeat.'
    );
    expect(snapshot.context.repeat).toEqual(repeat);
    expect(effects.setDue).not.toHaveBeenCalled();
  });

  it('forgets the message when the repeat is removed, then sets no due date and no repeat', () => {
    const { actor, effects } = startDueDialog();
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'weekly' as const, interval: 1, days: ['wednesday' as const] },
      ends: { type: 'never' as const },
    };

    actor.send({
      type: 'opened',
      due: { date: '2026-12-16', time: '', isOptional: false },
      repeat,
      today: '2026-12-16',
    });
    actor.send({ type: 'draftChanged', draft: '' });
    actor.send({ type: 'setPressed', repeat, today: '2026-12-16', firstDayOfWeek: 'monday' });
    actor.send({ type: 'presetChosen', preset: 'none' });
    const error = actor.getSnapshot().context.error;
    actor.send({ type: 'setPressed', repeat, today: '2026-12-16', firstDayOfWeek: 'monday' });

    expect(error).toBeNull();
    expect(effects.setDue).toHaveBeenCalledWith({ date: '', time: '', isOptional: false }, null);
  });

  it('sets no due date when the repeat was removed elsewhere while the date was emptied', () => {
    const { actor, effects } = startDueDialog();
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'weekly' as const, interval: 1, days: ['wednesday' as const] },
      ends: { type: 'never' as const },
    };

    actor.send({
      type: 'opened',
      due: { date: '2026-12-16', time: '', isOptional: false },
      repeat,
      today: '2026-12-16',
    });
    actor.send({ type: 'draftChanged', draft: '' });
    actor.send({ type: 'setPressed', repeat: null, today: '2026-12-16', firstDayOfWeek: 'monday' });

    expect(actor.getSnapshot().value).toBe('closed');
    expect(effects.setDue).toHaveBeenCalledWith({ date: '', time: '', isOptional: false }, null);
  });
});
