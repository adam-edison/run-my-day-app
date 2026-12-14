import { describe, expect, it } from 'vitest';

import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('due dialog machine', () => {
  it('opens the date dialog with the current due date when the date field gets focus', () => {
    const { actor } = startDueDialog();

    actor.send({ type: 'fieldFocused', field: 'date', due: { date: '2026-12-20', time: '' } });

    expect(actor.getSnapshot()).toMatchObject({
      value: 'open',
      context: { field: 'date', draft: '2026-12-20', error: null },
    });
  });

  it('opens the time dialog with the current due time when its icon is pressed', () => {
    const { actor } = startDueDialog();

    actor.send({ type: 'opened', field: 'time', due: { date: '2026-12-20', time: '09:30' } });

    expect(actor.getSnapshot()).toMatchObject({
      value: 'open',
      context: { field: 'time', draft: '09:30' },
    });
  });

  it('sets the typed due date, closes, and returns focus to the date field', () => {
    const { actor, effects } = startDueDialog();

    actor.send({ type: 'opened', field: 'date', due: { date: '', time: '' } });
    actor.send({ type: 'draftChanged', draft: '2026-12-20' });
    actor.send({ type: 'setPressed', due: { date: '', time: '' } });

    expect(actor.getSnapshot().value).toBe('closed');
    expect(effects.setDue).toHaveBeenCalledWith({ date: '2026-12-20', time: '' });
    expect(effects.returnFocus).toHaveBeenCalledWith('date');
  });

  it('keeps the due time when it sets a due date', () => {
    const { actor, effects } = startDueDialog();

    actor.send({ type: 'opened', field: 'date', due: { date: '2026-12-20', time: '09:30' } });
    actor.send({ type: 'draftChanged', draft: '2026-12-25' });
    actor.send({ type: 'setPressed', due: { date: '2026-12-20', time: '09:30' } });

    expect(effects.setDue).toHaveBeenCalledWith({ date: '2026-12-25', time: '09:30' });
  });

  it('closes without setting anything when dismissed, and returns focus to the field', () => {
    const { actor, effects } = startDueDialog();

    actor.send({ type: 'opened', field: 'time', due: { date: '2026-12-20', time: '09:30' } });
    actor.send({ type: 'draftChanged', draft: '10:00' });
    actor.send({ type: 'dismissed' });

    expect(actor.getSnapshot().value).toBe('closed');
    expect(effects.setDue).not.toHaveBeenCalled();
    expect(effects.returnFocus).toHaveBeenCalledWith('time');
  });

  it('stays open with the date error when the typed date does not exist', () => {
    const { actor, effects } = startDueDialog();

    actor.send({ type: 'opened', field: 'date', due: { date: '2026-12-20', time: '' } });
    actor.send({ type: 'draftChanged', draft: '2026-13-40' });
    actor.send({ type: 'setPressed', due: { date: '2026-12-20', time: '' } });

    expect(actor.getSnapshot()).toMatchObject({
      value: 'open',
      context: { error: 'Enter the date as year-month-day, such as 2026-12-18.' },
    });
    expect(effects.setDue).not.toHaveBeenCalled();
  });

  it('stays open with the time error when the typed time is not hours and minutes', () => {
    const { actor } = startDueDialog();

    actor.send({ type: 'opened', field: 'time', due: { date: '2026-12-20', time: '' } });
    actor.send({ type: 'draftChanged', draft: '25:99' });
    actor.send({ type: 'setPressed', due: { date: '2026-12-20', time: '' } });

    expect(actor.getSnapshot()).toMatchObject({
      value: 'open',
      context: { error: 'Enter the time as hours:minutes, such as 17:00.' },
    });
  });

  it('refuses a due time while the task has no due date', () => {
    const { actor } = startDueDialog();

    actor.send({ type: 'opened', field: 'time', due: { date: '', time: '' } });
    actor.send({ type: 'draftChanged', draft: '09:30' });
    actor.send({ type: 'setPressed', due: { date: '', time: '' } });

    expect(actor.getSnapshot()).toMatchObject({
      value: 'open',
      context: { error: 'Set the due date first.' },
    });
  });

  it('clears the error when the draft changes', () => {
    const { actor } = startDueDialog();

    actor.send({ type: 'opened', field: 'date', due: { date: '', time: '' } });
    actor.send({ type: 'draftChanged', draft: '2026-13-40' });
    actor.send({ type: 'setPressed', due: { date: '', time: '' } });
    actor.send({ type: 'draftChanged', draft: '2026-12-2' });

    expect(actor.getSnapshot().context.error).toBeNull();
  });

  it('sets an empty due date to clear it', () => {
    const { actor, effects } = startDueDialog();

    actor.send({ type: 'opened', field: 'date', due: { date: '2026-12-20', time: '' } });
    actor.send({ type: 'draftChanged', draft: '' });
    actor.send({ type: 'setPressed', due: { date: '2026-12-20', time: '' } });

    expect(actor.getSnapshot().value).toBe('closed');
    expect(effects.setDue).toHaveBeenCalledWith({ date: '', time: '' });
  });

  it('does not reopen when focus returns to the field after closing', () => {
    const { actor } = startDueDialog();

    actor.send({ type: 'opened', field: 'date', due: { date: '', time: '' } });
    actor.send({ type: 'dismissed' });
    actor.send({ type: 'fieldFocused', field: 'date', due: { date: '', time: '' } });

    expect(actor.getSnapshot().value).toBe('closed');
  });

  it('reopens on the next focus after the returning focus', () => {
    const { actor } = startDueDialog();

    actor.send({ type: 'opened', field: 'date', due: { date: '', time: '' } });
    actor.send({ type: 'dismissed' });
    actor.send({ type: 'fieldFocused', field: 'date', due: { date: '', time: '' } });
    actor.send({ type: 'fieldFocused', field: 'date', due: { date: '', time: '' } });

    expect(actor.getSnapshot().value).toBe('open');
  });

  it('opens the other field on focus right after a dialog closes', () => {
    const { actor } = startDueDialog();

    actor.send({ type: 'opened', field: 'date', due: { date: '2026-12-20', time: '' } });
    actor.send({ type: 'dismissed' });
    actor.send({ type: 'fieldFocused', field: 'time', due: { date: '2026-12-20', time: '' } });

    expect(actor.getSnapshot()).toMatchObject({ value: 'open', context: { field: 'time' } });
  });

  it('reopens when the field that already has focus is pressed', () => {
    const { actor } = startDueDialog();

    actor.send({ type: 'opened', field: 'date', due: { date: '2026-12-20', time: '' } });
    actor.send({ type: 'dismissed' });
    actor.send({ type: 'opened', field: 'date', due: { date: '2026-12-20', time: '' } });

    expect(actor.getSnapshot()).toMatchObject({
      value: 'open',
      context: { field: 'date', draft: '2026-12-20' },
    });
  });

  it('clears the due time too when it sets an empty due date', () => {
    const { actor, effects } = startDueDialog();

    actor.send({ type: 'opened', field: 'date', due: { date: '2026-12-20', time: '09:30' } });
    actor.send({ type: 'draftChanged', draft: '' });
    actor.send({ type: 'setPressed', due: { date: '2026-12-20', time: '09:30' } });

    expect(actor.getSnapshot().value).toBe('closed');
    expect(effects.setDue).toHaveBeenCalledWith({ date: '', time: '' });
  });

  it('keeps the due time that changed while the date dialog was open', () => {
    const { actor, effects } = startDueDialog();

    actor.send({ type: 'opened', field: 'date', due: { date: '2026-12-20', time: '09:30' } });
    actor.send({ type: 'draftChanged', draft: '2026-12-25' });
    actor.send({ type: 'setPressed', due: { date: '2026-12-20', time: '' } });

    expect(effects.setDue).toHaveBeenCalledWith({ date: '2026-12-25', time: '' });
  });
});
