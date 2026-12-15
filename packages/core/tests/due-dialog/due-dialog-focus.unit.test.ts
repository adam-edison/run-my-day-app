import { describe, expect, it } from 'vitest';

import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('due dialog focus', () => {
  it('does not reopen when focus returns to the field after closing', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'dismissed' });
    actor.send({
      type: 'fieldFocused',
      field: 'date',
      due: { date: '', time: '' },
      today: '2026-12-13',
      repeat: null,
    });

    expect(actor.getSnapshot().value).toBe('closed');
  });

  it('reopens on the next focus after the returning focus', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'dismissed' });
    actor.send({
      type: 'fieldFocused',
      field: 'date',
      due: { date: '', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({
      type: 'fieldFocused',
      field: 'date',
      due: { date: '', time: '' },
      today: '2026-12-13',
      repeat: null,
    });

    expect(actor.getSnapshot().value).toEqual({ open: 'date' });
  });

  it('opens the other field on focus right after a dialog closes', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '2026-12-20', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'dismissed' });
    actor.send({
      type: 'fieldFocused',
      field: 'time',
      due: { date: '2026-12-20', time: '' },
      today: '2026-12-13',
      repeat: null,
    });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: 'hour' },
      context: { field: 'time' },
    });
  });

  it('reopens when the field that already has focus is pressed', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '2026-12-20', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'dismissed' });
    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '2026-12-20', time: '' },
      today: '2026-12-13',
      repeat: null,
    });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: 'date' },
      context: { field: 'date', draft: '2026-12-20' },
    });
  });
});
