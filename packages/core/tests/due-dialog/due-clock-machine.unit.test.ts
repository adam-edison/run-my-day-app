import { describe, expect, it } from 'vitest';

import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('due dialog clock', () => {
  it('opens the time dialog on the hour mode', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'time',
      due: { date: '2026-12-20', time: '09:30' },
      today: '2026-12-13',
    });

    expect(actor.getSnapshot().value).toEqual({ open: 'hour' });
  });

  it('chooses hour 17 at 17:00 and moves to the minute mode', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'time',
      due: { date: '2026-12-20', time: '' },
      today: '2026-12-13',
    });
    actor.send({ type: 'hourChosen', hour: 17 });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: 'minute' },
      context: { draft: '17:00' },
    });
  });

  it('chooses minute 15 after hour 17 for 17:15', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'time',
      due: { date: '2026-12-20', time: '' },
      today: '2026-12-13',
    });
    actor.send({ type: 'hourChosen', hour: 17 });
    actor.send({ type: 'minuteChosen', minute: 15 });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: 'minute' },
      context: { draft: '17:15' },
    });
  });

  it('keeps the hour while the dragged hand passes minutes 45, 46, and 47', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'time',
      due: { date: '2026-12-20', time: '' },
      today: '2026-12-13',
    });
    actor.send({ type: 'hourChosen', hour: 17 });
    actor.send({ type: 'minuteChosen', minute: 45 });
    actor.send({ type: 'minuteChosen', minute: 46 });
    actor.send({ type: 'minuteChosen', minute: 47 });

    expect(actor.getSnapshot().context.draft).toBe('17:47');
  });

  it('sets 09:00 from the hour alone', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'time',
      due: { date: '2026-12-20', time: '17:00' },
      today: '2026-12-13',
    });
    actor.send({ type: 'hourChosen', hour: 9 });
    actor.send({ type: 'setPressed', due: { date: '2026-12-20', time: '17:00' } });

    expect(actor.getSnapshot().value).toBe('closed');
    expect(effects.setDue).toHaveBeenCalledWith({ date: '2026-12-20', time: '09:00' });
  });

  it('discards the clock choice when dismissed', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'time',
      due: { date: '2026-12-20', time: '17:00' },
      today: '2026-12-13',
    });
    actor.send({ type: 'hourChosen', hour: 8 });
    actor.send({ type: 'dismissed' });

    expect(actor.getSnapshot().value).toBe('closed');
    expect(effects.setDue).not.toHaveBeenCalled();
  });

  it('goes back to the hour mode and changes 17:15 to 08:00', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'time',
      due: { date: '2026-12-20', time: '17:15' },
      today: '2026-12-13',
    });
    actor.send({ type: 'minuteModeChosen' });
    actor.send({ type: 'hourModeChosen' });
    actor.send({ type: 'hourChosen', hour: 8 });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: 'minute' },
      context: { draft: '08:00' },
    });
  });

  it('stays on the hour mode when the minute mode is chosen without a time', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'time',
      due: { date: '2026-12-20', time: '' },
      today: '2026-12-13',
    });
    actor.send({ type: 'minuteModeChosen' });

    expect(actor.getSnapshot().value).toEqual({ open: 'hour' });
  });

  it('opens on the hour mode again after closing on the minute mode', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'time',
      due: { date: '2026-12-20', time: '17:15' },
      today: '2026-12-13',
    });
    actor.send({ type: 'minuteModeChosen' });
    actor.send({ type: 'dismissed' });
    actor.send({
      type: 'opened',
      field: 'time',
      due: { date: '2026-12-20', time: '17:15' },
      today: '2026-12-13',
    });

    expect(actor.getSnapshot().value).toEqual({ open: 'hour' });
  });

  it('goes back to the hour mode and keeps the typed draft when the draft stops being a time', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'time',
      due: { date: '2026-12-20', time: '' },
      today: '2026-12-13',
    });
    actor.send({ type: 'hourChosen', hour: 17 });
    actor.send({ type: 'draftChanged', draft: '1' });
    actor.send({ type: 'minuteChosen', minute: 15 });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: 'hour' },
      context: { draft: '1' },
    });
  });

  it('does not change the date draft when an hour is chosen in the date dialog', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '2026-12-20', time: '' },
      today: '2026-12-13',
    });
    actor.send({ type: 'hourChosen', hour: 8 });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: 'date' },
      context: { draft: '2026-12-20' },
    });
  });

  it('replaces a typed 10:30 with 12:00 when hour 12 is chosen', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'time',
      due: { date: '2026-12-20', time: '' },
      today: '2026-12-13',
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
    });
    actor.send({ type: 'draftChanged', draft: '25:99' });
    actor.send({ type: 'setPressed', due: { date: '2026-12-20', time: '' } });
    actor.send({ type: 'hourChosen', hour: 6 });

    expect(actor.getSnapshot().context).toMatchObject({ draft: '06:00', error: null });
  });

  it('refuses a clock time while the task has no due date', () => {
    const { actor, effects } = startDueDialog();

    actor.send({ type: 'opened', field: 'time', due: { date: '', time: '' }, today: '2026-12-13' });
    actor.send({ type: 'hourChosen', hour: 8 });
    actor.send({ type: 'setPressed', due: { date: '', time: '' } });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: 'minute' },
      context: { error: 'Set the due date first.' },
    });
    expect(effects.setDue).not.toHaveBeenCalled();
  });
});
