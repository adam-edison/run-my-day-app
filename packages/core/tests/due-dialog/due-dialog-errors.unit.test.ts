import { describe, expect, it } from 'vitest';

import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('due dialog errors', () => {
  it('stays open with the date error when the typed date does not exist', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '2026-12-20', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'draftChanged', draft: '2026-13-40' });
    actor.send({
      type: 'setPressed',
      due: { date: '2026-12-20', time: '' },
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
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'time',
      due: { date: '2026-12-20', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'draftChanged', draft: '25:99' });
    actor.send({
      type: 'setPressed',
      due: { date: '2026-12-20', time: '' },
      repeat: null,
      today: '2026-12-13',
      firstDayOfWeek: 'monday',
    });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: 'hour' },
      context: { error: 'Enter the time as hours:minutes, such as 17:00.' },
    });
  });

  it('refuses a due time while the task has no due date', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'time',
      due: { date: '', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'draftChanged', draft: '09:30' });
    actor.send({
      type: 'setPressed',
      due: { date: '', time: '' },
      repeat: null,
      today: '2026-12-13',
      firstDayOfWeek: 'monday',
    });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: 'hour' },
      context: { error: 'Set the due date first.' },
    });
  });

  it('clears the error when the draft changes', () => {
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
    actor.send({ type: 'draftChanged', draft: '2026-12-2' });

    expect(actor.getSnapshot().context.error).toBeNull();
  });
});
