import { describe, expect, it } from 'vitest';

import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('due dialog machine', () => {
  it('opens the date dialog with the current due date when the date field gets focus', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'fieldFocused',
      due: { date: '2026-12-20', time: '', isOptional: false },
      today: '2026-12-13',
      repeat: null,
    });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: 'date' },
      context: { draft: '2026-12-20', error: null },
    });
  });

  it('opens the date dialog with the current due date and due time when its icon is pressed', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-20', time: '09:30', isOptional: false },
      today: '2026-12-13',
      repeat: null,
    });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: 'date' },
      context: { draft: '2026-12-20', timeDraft: '09:30' },
    });
  });

  it('sets the typed due date and due time together', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '', time: '', isOptional: false },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'draftChanged', draft: '2026-12-20' });
    actor.send({ type: 'timeChanged', time: '08:00' });
    actor.send({
      type: 'setPressed',
      repeat: null,
      today: '2026-12-13',
      firstDayOfWeek: 'monday',
    });

    expect(actor.getSnapshot().value).toBe('closed');
    expect(effects.setDue).toHaveBeenCalledWith(
      { date: '2026-12-20', time: '08:00', isOptional: false },
      null
    );
  });

  it('removes the due time when its field is emptied', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-20', time: '09:30', isOptional: false },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'timeChanged', time: '' });
    actor.send({
      type: 'setPressed',
      repeat: null,
      today: '2026-12-13',
      firstDayOfWeek: 'monday',
    });

    expect(effects.setDue).toHaveBeenCalledWith(
      { date: '2026-12-20', time: '', isOptional: false },
      null
    );
  });

  it('sets the typed due date, closes, and returns focus to the Due field', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '', time: '', isOptional: false },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'draftChanged', draft: '2026-12-20' });
    actor.send({
      type: 'setPressed',
      repeat: null,
      today: '2026-12-13',
      firstDayOfWeek: 'monday',
    });

    expect(actor.getSnapshot().value).toBe('closed');
    expect(effects.setDue).toHaveBeenCalledWith(
      { date: '2026-12-20', time: '', isOptional: false },
      null
    );
    expect(effects.returnFocus).toHaveBeenCalledOnce();
  });

  it('keeps the due time when it sets a due date', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-20', time: '09:30', isOptional: false },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'draftChanged', draft: '2026-12-25' });
    actor.send({
      type: 'setPressed',
      repeat: null,
      today: '2026-12-13',
      firstDayOfWeek: 'monday',
    });

    expect(effects.setDue).toHaveBeenCalledWith(
      { date: '2026-12-25', time: '09:30', isOptional: false },
      null
    );
  });

  it('closes without setting anything when dismissed, and returns focus to the field', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-20', time: '09:30', isOptional: false },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'timeChanged', time: '10:00' });
    actor.send({ type: 'dismissed' });

    expect(actor.getSnapshot().value).toBe('closed');
    expect(effects.setDue).not.toHaveBeenCalled();
    expect(effects.returnFocus).toHaveBeenCalledOnce();
  });

  it('sets an empty due date to clear it', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-20', time: '', isOptional: false },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'draftChanged', draft: '' });
    actor.send({
      type: 'setPressed',
      repeat: null,
      today: '2026-12-13',
      firstDayOfWeek: 'monday',
    });

    expect(actor.getSnapshot().value).toBe('closed');
    expect(effects.setDue).toHaveBeenCalledWith({ date: '', time: '', isOptional: false }, null);
  });

  it('clears the due time too when it sets an empty due date with a time', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-20', time: '09:30', isOptional: false },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'draftChanged', draft: '' });
    actor.send({ type: 'timeChanged', time: '08:00' });
    actor.send({
      type: 'setPressed',
      repeat: null,
      today: '2026-12-13',
      firstDayOfWeek: 'monday',
    });

    expect(actor.getSnapshot().value).toBe('closed');
    expect(effects.setDue).toHaveBeenCalledWith({ date: '', time: '', isOptional: false }, null);
  });
});
