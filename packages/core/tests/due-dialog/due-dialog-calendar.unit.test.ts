import { describe, expect, it } from 'vitest';

import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('due dialog calendar', () => {
  it('shows the month of the due date when the date dialog opens', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '2027-03-05', time: '' },
      today: '2026-12-13',
      repeat: null,
    });

    expect(actor.getSnapshot().context.month).toBe('2027-03');
  });

  it('shows this month when the date dialog opens without a due date', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '', time: '' },
      today: '2026-12-13',
      repeat: null,
    });

    expect(actor.getSnapshot().context.month).toBe('2026-12');
  });

  it('puts tomorrow into the field without setting the due date or closing', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'shortcutChosen', shortcut: 'tomorrow', today: '2026-12-13' });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: 'date' },
      context: { draft: '2026-12-14', month: '2026-12' },
    });
    expect(effects.setDue).not.toHaveBeenCalled();
  });

  it('moves to February 2027 when Next month from January 31 puts February 28 into the field', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '', time: '' },
      today: '2027-01-31',
      repeat: null,
    });
    actor.send({ type: 'shortcutChosen', shortcut: 'nextMonth', today: '2027-01-31' });

    expect(actor.getSnapshot().context).toMatchObject({ draft: '2027-02-28', month: '2027-02' });
  });

  it('clears the error when a shortcut puts a date into the field', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'draftChanged', draft: '2026-13-40' });
    actor.send({
      type: 'setPressed',
      due: { date: '', time: '' },
      repeat: null,
      today: '2026-12-13',
      firstDayOfWeek: 'monday',
    });
    actor.send({ type: 'shortcutChosen', shortcut: 'today', today: '2026-12-13' });

    expect(actor.getSnapshot().context).toMatchObject({ draft: '2026-12-13', error: null });
  });

  it('moves to March 2027 when 2027-03-05 is typed, and stays there for a date that does not exist', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'draftChanged', draft: '2027-03-05' });
    const typedMonth = actor.getSnapshot().context.month;
    actor.send({ type: 'draftChanged', draft: '2027-02-30' });

    expect([typedMonth, actor.getSnapshot().context.month]).toEqual(['2027-03', '2027-03']);
  });

  it('shows the next and previous months without changing the field', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '2026-12-20', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'monthShifted', change: 1 });
    const nextMonth = actor.getSnapshot().context.month;
    actor.send({ type: 'monthShifted', change: -1 });
    actor.send({ type: 'monthShifted', change: -1 });

    expect([nextMonth, actor.getSnapshot().context.month]).toEqual(['2027-01', '2026-11']);
    expect(actor.getSnapshot().context.draft).toBe('2026-12-20');
  });

  it('returns from March 2027 to this month, December 2026', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '2027-03-05', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'thisMonthPressed', today: '2026-12-13' });

    expect(actor.getSnapshot().context.month).toBe('2026-12');
  });

  it('sets the pressed day as the due date when Set date is pressed', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'draftChanged', draft: '2026-12-24' });
    actor.send({
      type: 'setPressed',
      due: { date: '', time: '' },
      repeat: null,
      today: '2026-12-13',
      firstDayOfWeek: 'monday',
    });

    expect(effects.setDue).toHaveBeenCalledWith({ date: '2026-12-24', time: '' }, null);
  });
});
