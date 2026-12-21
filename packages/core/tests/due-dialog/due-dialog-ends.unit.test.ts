import { describe, expect, it } from 'vitest';

import { isEndsShown, toEditedEnds } from '../../src/due-dialog/due-dialog';
import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('repeat ends in the due date dialog', () => {
  it('shows no repeat ends until a preset is chosen, then shows Endless', () => {
    const { actor } = startDueDialog();
    const due = { date: '2026-12-14', time: '', isOptional: false };

    actor.send({ type: 'opened', due, repeat: null, today: '2026-12-14' });
    const isShownBefore = isEndsShown(actor.getSnapshot().context);
    actor.send({ type: 'presetChosen', preset: 'daily' });

    expect(isShownBefore).toBe(false);
    expect(isEndsShown(actor.getSnapshot().context)).toBe(true);
    expect(toEditedEnds(actor.getSnapshot().context)).toEqual({
      choice: 'never',
      date: '',
      count: '',
    });
  });

  it('sets a daily repeat that ends after 2 times', () => {
    const { actor, effects } = startDueDialog();
    const due = { date: '2026-12-14', time: '', isOptional: false };

    actor.send({ type: 'opened', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'endsChosen', choice: 'afterCount', today: '2026-12-14' });
    actor.send({ type: 'endCountChanged', count: '2' });
    actor.send({ type: 'endCountSet' });
    actor.send({
      type: 'setPressed',
      repeat: null,
      today: '2026-12-14',
      firstDayOfWeek: 'monday',
    });

    expect(effects.setDue).toHaveBeenCalledWith(due, {
      type: 'dueDates',
      ifMissed: 'oweAll',
      rule: { frequency: 'daily', interval: 1, skipWeekends: false },
      ends: { type: 'afterCount', count: 2, completedCount: 0 },
    });
  });

  it('sets a weekly repeat whose end date is its next due date', () => {
    const { actor, effects } = startDueDialog();
    const due = { date: '2026-12-14', time: '', isOptional: false };

    actor.send({ type: 'opened', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'weekly' });
    actor.send({ type: 'endsChosen', choice: 'onDate', today: '2026-12-14' });
    actor.send({ type: 'endDatePressed', date: '2026-12-21' });
    actor.send({
      type: 'setPressed',
      repeat: null,
      today: '2026-12-14',
      firstDayOfWeek: 'monday',
    });

    expect(effects.setDue).toHaveBeenCalledWith(due, {
      type: 'dueDates',
      ifMissed: 'oweAll',
      rule: { frequency: 'weekly', interval: 1, days: ['monday'] },
      ends: { type: 'onDate', date: '2026-12-21' },
    });
  });

  it('moves the due date of a repeat on its last time without asking for a new end', () => {
    const { actor, effects } = startDueDialog();
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'afterCount' as const, count: 1, completedCount: 0 },
    };
    const due = { date: '2026-12-15', time: '', isOptional: false };

    actor.send({ type: 'opened', due, repeat, today: '2026-12-14' });
    actor.send({ type: 'draftChanged', draft: '2026-12-16' });
    actor.send({ type: 'setPressed', repeat, today: '2026-12-14', firstDayOfWeek: 'monday' });

    expect(effects.setDue).toHaveBeenCalledWith(
      { date: '2026-12-16', time: '', isOptional: false },
      repeat
    );
  });

  it('opens the end date calendar on the due month when End by a date is chosen', () => {
    const { actor } = startDueDialog();
    const due = { date: '2027-01-11', time: '', isOptional: false };

    actor.send({ type: 'opened', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'endsChosen', choice: 'onDate', today: '2026-12-14' });

    expect(actor.getSnapshot().value).toEqual({ open: 'endCalendar' });
    expect(actor.getSnapshot().context.endMonth).toBe('2027-01');
  });

  it('goes back to Endless when the end date calendar closes with no day pressed', () => {
    const { actor } = startDueDialog();
    const due = { date: '2027-01-11', time: '', isOptional: false };

    actor.send({ type: 'opened', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'endsChosen', choice: 'onDate', today: '2026-12-14' });
    actor.send({ type: 'endCalendarClosed' });

    expect(actor.getSnapshot().value).toEqual({ open: 'date' });
    expect(toEditedEnds(actor.getSnapshot().context)).toEqual({
      choice: 'never',
      date: '',
      count: '',
    });
  });

  it('opens the end date calendar again on the set end month, shows the next month, and closes it with the pressed date', () => {
    const { actor } = startDueDialog();
    const due = { date: '2026-12-14', time: '', isOptional: false };

    actor.send({ type: 'opened', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'endsChosen', choice: 'onDate', today: '2026-12-14' });
    actor.send({ type: 'endMonthShifted', change: 1 });
    actor.send({ type: 'endDatePressed', date: '2027-01-20' });
    actor.send({ type: 'endsChosen', choice: 'onDate', today: '2026-12-14' });
    const openedMonth = actor.getSnapshot().context.endMonth;
    actor.send({ type: 'endMonthShifted', change: 1 });
    const shiftedMonth = actor.getSnapshot().context.endMonth;
    actor.send({ type: 'endDatePressed', date: '2027-02-05' });

    expect([openedMonth, shiftedMonth]).toEqual(['2027-01', '2027-02']);
    expect(actor.getSnapshot().value).toEqual({ open: 'date' });
    expect(toEditedEnds(actor.getSnapshot().context)).toEqual({
      choice: 'onDate',
      date: '2027-02-05',
      count: '',
    });
  });

  it('keeps the typed count when the choice moves to Endless and back', () => {
    const { actor } = startDueDialog();
    const due = { date: '2026-12-14', time: '', isOptional: false };

    actor.send({ type: 'opened', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'endsChosen', choice: 'afterCount', today: '2026-12-14' });
    actor.send({ type: 'endCountChanged', count: '5' });
    actor.send({ type: 'endCountSet' });
    actor.send({ type: 'endsChosen', choice: 'never', today: '2026-12-14' });
    actor.send({ type: 'endsChosen', choice: 'afterCount', today: '2026-12-14' });

    expect(toEditedEnds(actor.getSnapshot().context)).toEqual({
      choice: 'afterCount',
      date: '',
      count: '5',
    });
  });
});
