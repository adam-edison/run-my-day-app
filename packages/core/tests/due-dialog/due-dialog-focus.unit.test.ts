import { describe, expect, it } from 'vitest';

import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('due dialog focus', () => {
  it('does not reopen when focus returns to the field after closing', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      isTyping: true,
      due: { date: '', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'dismissed' });
    actor.send({
      type: 'fieldFocused',
      isTyping: true,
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
      isTyping: true,
      due: { date: '', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'dismissed' });
    actor.send({
      type: 'fieldFocused',
      isTyping: true,
      due: { date: '', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({
      type: 'fieldFocused',
      isTyping: true,
      due: { date: '', time: '' },
      today: '2026-12-13',
      repeat: null,
    });

    expect(actor.getSnapshot().value).toEqual({ open: 'date' });
  });

  it('reopens when the field that already has focus is pressed', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      isTyping: true,
      due: { date: '2026-12-20', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'dismissed' });
    actor.send({
      type: 'opened',
      isTyping: true,
      due: { date: '2026-12-20', time: '' },
      today: '2026-12-13',
      repeat: null,
    });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: 'date' },
      context: { draft: '2026-12-20' },
    });
  });
});
