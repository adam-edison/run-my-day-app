import { describe, expect, it } from 'vitest';

import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('due dialog clock', () => {
  it('opens the clock on the hour mode from the date dialog', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-20', time: '09:30' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'clockOpened' });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: { clock: 'hour' } },
      context: { draft: '2026-12-20', timeDraft: '09:30' },
    });
  });

  it('chooses hour 17 at 17:00 and moves to the minute mode', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-20', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'clockOpened' });
    actor.send({ type: 'hourChosen', hour: 17 });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: { clock: 'minute' } },
      context: { timeDraft: '17:00' },
    });
  });

  it('chooses minute 15 after hour 17 for 17:15', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-20', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'clockOpened' });
    actor.send({ type: 'hourChosen', hour: 17 });
    actor.send({ type: 'minuteChosen', minute: 15 });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: { clock: 'minute' } },
      context: { timeDraft: '17:15' },
    });
  });

  it('keeps the hour while the dragged hand passes minutes 45, 46, and 47', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-20', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'clockOpened' });
    actor.send({ type: 'hourChosen', hour: 17 });
    actor.send({ type: 'minuteChosen', minute: 45 });
    actor.send({ type: 'minuteChosen', minute: 46 });
    actor.send({ type: 'minuteChosen', minute: 47 });

    expect(actor.getSnapshot().context.timeDraft).toBe('17:47');
  });

  it('returns to the date dialog with 09:00 after Set time, and sets the date and 09:00', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-20', time: '17:00' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'clockOpened' });
    actor.send({ type: 'hourChosen', hour: 9 });
    actor.send({ type: 'clockSet' });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: 'date' },
      context: { timeDraft: '09:00' },
    });

    actor.send({
      type: 'setPressed',
      repeat: null,
      today: '2026-12-13',
      firstDayOfWeek: 'monday',
    });

    expect(actor.getSnapshot().value).toBe('closed');
    expect(effects.setDue).toHaveBeenCalledWith({ date: '2026-12-20', time: '09:00' }, null);
  });

  it('keeps the time from before the clock opened when the clock is closed', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-20', time: '17:00' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'timeChanged', time: '8' });
    actor.send({ type: 'clockOpened' });
    actor.send({ type: 'hourChosen', hour: 17 });
    actor.send({ type: 'clockClosed' });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: 'date' },
      context: { timeDraft: '8' },
    });
    expect(effects.setDue).not.toHaveBeenCalled();
  });

  it('discards the clock choice when the date dialog is dismissed', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-20', time: '17:00' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'clockOpened' });
    actor.send({ type: 'hourChosen', hour: 8 });
    actor.send({ type: 'clockSet' });
    actor.send({ type: 'dismissed' });

    expect(actor.getSnapshot().value).toBe('closed');
    expect(effects.setDue).not.toHaveBeenCalled();
  });

  it('goes back to the hour mode and changes 17:15 to 08:00', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-20', time: '17:15' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'clockOpened' });
    actor.send({ type: 'minuteModeChosen' });
    actor.send({ type: 'hourModeChosen' });
    actor.send({ type: 'hourChosen', hour: 8 });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: { clock: 'minute' } },
      context: { timeDraft: '08:00' },
    });
  });

  it('stays on the hour mode when the minute mode is chosen without a time', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-20', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'clockOpened' });
    actor.send({ type: 'minuteModeChosen' });

    expect(actor.getSnapshot().value).toEqual({ open: { clock: 'hour' } });
  });

  it('opens on the hour mode again after Set time on the minute mode', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-20', time: '17:15' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'clockOpened' });
    actor.send({ type: 'minuteModeChosen' });
    actor.send({ type: 'clockSet' });
    actor.send({ type: 'clockOpened' });

    expect(actor.getSnapshot().value).toEqual({ open: { clock: 'hour' } });
  });

  it('goes back to the hour mode and keeps the typed time when it stops being a time', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-20', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'clockOpened' });
    actor.send({ type: 'hourChosen', hour: 17 });
    actor.send({ type: 'timeChanged', time: '1' });
    actor.send({ type: 'minuteChosen', minute: 15 });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: { clock: 'hour' } },
      context: { timeDraft: '1' },
    });
  });

  it('does not change the time when an hour is chosen while the clock is closed', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-20', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'hourChosen', hour: 8 });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: 'date' },
      context: { draft: '2026-12-20', timeDraft: '' },
    });
  });
});
