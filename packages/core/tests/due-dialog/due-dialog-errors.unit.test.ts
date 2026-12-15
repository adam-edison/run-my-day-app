import { describe, expect, it } from 'vitest';

import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('due dialog errors', () => {
  it('stays open with the date error when the typed date does not exist', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      isTyping: true,
      due: { date: '2026-12-20', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'draftChanged', draft: '2026-13-40' });
    actor.send({
      type: 'setPressed',
      repeat: null,
      today: '2026-12-13',
      firstDayOfWeek: 'monday',
    });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: 'date' },
      context: { error: 'Enter the date as year-month-day, such as 2026-12-18.' },
    });
    expect(effects.setDue).not.toHaveBeenCalled();
  });

  it('stays open with the time error when the typed time is not hours and minutes', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      isTyping: true,
      due: { date: '2026-12-20', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'timeChanged', time: '25:99' });
    actor.send({
      type: 'setPressed',
      repeat: null,
      today: '2026-12-13',
      firstDayOfWeek: 'monday',
    });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: 'date' },
      context: { error: null, timeError: 'Enter the time as hours:minutes, such as 17:00.' },
    });
    expect(effects.setDue).not.toHaveBeenCalled();
  });

  it('refuses a typed due time and keeps it when the task had no due date', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      isTyping: true,
      due: { date: '', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'timeChanged', time: '09:30' });
    actor.send({
      type: 'setPressed',
      repeat: null,
      today: '2026-12-13',
      firstDayOfWeek: 'monday',
    });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: 'date' },
      context: { timeDraft: '09:30', timeError: 'Set the due date first.' },
    });
    expect(effects.setDue).not.toHaveBeenCalled();
  });

  it('clears the time error when the time changes', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      isTyping: true,
      due: { date: '2026-12-20', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'timeChanged', time: '8' });
    actor.send({
      type: 'setPressed',
      repeat: null,
      today: '2026-12-13',
      firstDayOfWeek: 'monday',
    });
    actor.send({ type: 'timeChanged', time: '08:00' });

    expect(actor.getSnapshot().context.timeError).toBeNull();
  });

  it('clears the error when the draft changes', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      isTyping: true,
      due: { date: '', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'draftChanged', draft: '2026-13-40' });
    actor.send({
      type: 'setPressed',
      repeat: null,
      today: '2026-12-13',
      firstDayOfWeek: 'monday',
    });
    actor.send({ type: 'draftChanged', draft: '2026-12-2' });

    expect(actor.getSnapshot().context.error).toBeNull();
  });
});
