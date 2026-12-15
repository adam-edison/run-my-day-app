import { describe, expect, it } from 'vitest';

import { isEndsShown, toEditedEnds } from '../../src/due-dialog/due-dialog';
import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('repeat ends in the due date dialog', () => {
  it('shows no repeat ends until a preset is chosen, then shows Endless', () => {
    const { actor } = startDueDialog();
    const due = { date: '2026-12-14', time: '' };

    actor.send({ type: 'opened', field: 'date', due, repeat: null, today: '2026-12-14' });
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
    const due = { date: '2026-12-14', time: '' };

    actor.send({ type: 'opened', field: 'date', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'endsChosen', choice: 'afterCount' });
    actor.send({ type: 'endCountChanged', count: '2' });
    actor.send({
      type: 'setPressed',
      due,
      repeat: null,
      today: '2026-12-14',
      firstDayOfWeek: 'monday',
    });

    expect(effects.setDue).toHaveBeenCalledWith(due, {
      type: 'dueDates',
      rule: { frequency: 'daily', interval: 1, skipWeekends: false },
      ends: { type: 'afterCount', count: 2 },
    });
  });

  it('refuses a count of 1 because the task would never come due again', () => {
    const { actor, effects } = startDueDialog();
    const due = { date: '2026-12-14', time: '' };

    actor.send({ type: 'opened', field: 'date', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'endsChosen', choice: 'afterCount' });
    actor.send({ type: 'endCountChanged', count: '1' });
    actor.send({
      type: 'setPressed',
      due,
      repeat: null,
      today: '2026-12-14',
      firstDayOfWeek: 'monday',
    });

    expect(actor.getSnapshot().context.endsError).toBe('This task would never come due again.');
    expect(actor.getSnapshot().matches('open')).toBe(true);
    expect(effects.setDue).not.toHaveBeenCalled();
  });

  it('refuses an end date before the due date', () => {
    const { actor, effects } = startDueDialog();
    const due = { date: '2026-12-14', time: '' };

    actor.send({ type: 'opened', field: 'date', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'endsChosen', choice: 'onDate' });
    actor.send({ type: 'endDateChanged', date: '2026-12-13' });
    actor.send({
      type: 'setPressed',
      due,
      repeat: null,
      today: '2026-12-14',
      firstDayOfWeek: 'monday',
    });

    expect(actor.getSnapshot().context.endsError).toBe('Choose an end date after the due date.');
    expect(effects.setDue).not.toHaveBeenCalled();
  });

  it('refuses a weekly end date that allows no due date after the current one', () => {
    const { actor, effects } = startDueDialog();
    const due = { date: '2026-12-14', time: '' };

    actor.send({ type: 'opened', field: 'date', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'weekly' });
    actor.send({ type: 'endsChosen', choice: 'onDate' });
    actor.send({ type: 'endDateChanged', date: '2026-12-20' });
    actor.send({
      type: 'setPressed',
      due,
      repeat: null,
      today: '2026-12-14',
      firstDayOfWeek: 'monday',
    });

    expect(actor.getSnapshot().context.endsError).toBe('This task would never come due again.');
    expect(effects.setDue).not.toHaveBeenCalled();
  });

  it('sets a weekly repeat whose end date is its next due date', () => {
    const { actor, effects } = startDueDialog();
    const due = { date: '2026-12-14', time: '' };

    actor.send({ type: 'opened', field: 'date', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'weekly' });
    actor.send({ type: 'endsChosen', choice: 'onDate' });
    actor.send({ type: 'endDateChanged', date: '2026-12-21' });
    actor.send({
      type: 'setPressed',
      due,
      repeat: null,
      today: '2026-12-14',
      firstDayOfWeek: 'monday',
    });

    expect(effects.setDue).toHaveBeenCalledWith(due, {
      type: 'dueDates',
      rule: { frequency: 'weekly', interval: 1, days: ['monday'] },
      ends: { type: 'onDate', date: '2026-12-21' },
    });
  });

  it('asks for an end date when End by a date has none', () => {
    const { actor, effects } = startDueDialog();
    const due = { date: '2026-12-14', time: '' };

    actor.send({ type: 'opened', field: 'date', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'endsChosen', choice: 'onDate' });
    actor.send({
      type: 'setPressed',
      due,
      repeat: null,
      today: '2026-12-14',
      firstDayOfWeek: 'monday',
    });

    expect(actor.getSnapshot().context.endsError).toBe(
      'Enter the end date as year-month-day, such as 2026-12-18.'
    );
    expect(effects.setDue).not.toHaveBeenCalled();
  });

  it('refuses a due date moved past the end date that the repeat already has', () => {
    const { actor, effects } = startDueDialog();
    const repeat = {
      type: 'dueDates' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'onDate' as const, date: '2026-12-18' },
    };
    const due = { date: '2026-12-14', time: '' };

    actor.send({ type: 'opened', field: 'date', due, repeat, today: '2026-12-14' });
    actor.send({ type: 'draftChanged', draft: '2026-12-19' });
    actor.send({ type: 'setPressed', due, repeat, today: '2026-12-14', firstDayOfWeek: 'monday' });

    expect(actor.getSnapshot().context.endsError).toBe('Choose an end date after the due date.');
    expect(effects.setDue).not.toHaveBeenCalled();
  });

  it('moves the due date of a repeat on its last time without asking for a new end', () => {
    const { actor, effects } = startDueDialog();
    const repeat = {
      type: 'dueDates' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'afterCount' as const, count: 1 },
    };
    const due = { date: '2026-12-15', time: '' };

    actor.send({ type: 'opened', field: 'date', due, repeat, today: '2026-12-14' });
    actor.send({ type: 'draftChanged', draft: '2026-12-16' });
    actor.send({ type: 'setPressed', due, repeat, today: '2026-12-14', firstDayOfWeek: 'monday' });

    expect(effects.setDue).toHaveBeenCalledWith({ date: '2026-12-16', time: '' }, repeat);
  });

  it('opens the end date calendar on the due month and closes it with the pressed date', () => {
    const { actor } = startDueDialog();
    const due = { date: '2027-01-11', time: '' };

    actor.send({ type: 'opened', field: 'date', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'endsChosen', choice: 'onDate' });
    actor.send({ type: 'endCalendarOpened', today: '2026-12-14' });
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
    const due = { date: '2026-12-14', time: '' };

    actor.send({ type: 'opened', field: 'date', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'endsChosen', choice: 'afterCount' });
    actor.send({ type: 'endCountChanged', count: '5' });
    actor.send({ type: 'endsChosen', choice: 'never' });
    actor.send({ type: 'endsChosen', choice: 'afterCount' });

    expect(toEditedEnds(actor.getSnapshot().context)).toEqual({
      choice: 'afterCount',
      date: '',
      count: '5',
    });
  });
});
