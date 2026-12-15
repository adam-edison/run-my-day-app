import { describe, expect, it } from 'vitest';

import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('due dialog clock choices and errors', () => {
  it('replaces a typed 10:30 with 12:00 when hour 12 is chosen', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'time',
      due: { date: '2026-12-20', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'draftChanged', draft: '10:30' });
    actor.send({ type: 'hourChosen', hour: 12 });

    expect(actor.getSnapshot().context.draft).toBe('12:00');
  });

  it('clears the error when an hour is chosen', () => {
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
    actor.send({ type: 'hourChosen', hour: 6 });

    expect(actor.getSnapshot().context).toMatchObject({ draft: '06:00', error: null });
  });

  it('refuses a clock time while the task has no due date', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'time',
      due: { date: '', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'hourChosen', hour: 8 });
    actor.send({
      type: 'setPressed',
      due: { date: '', time: '' },
      repeat: null,
      today: '2026-12-13',
      firstDayOfWeek: 'monday',
    });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: 'minute' },
      context: { error: 'Set the due date first.' },
    });
    expect(effects.setDue).not.toHaveBeenCalled();
  });
});
