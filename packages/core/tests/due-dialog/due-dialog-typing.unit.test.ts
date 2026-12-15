import { describe, expect, it } from 'vitest';

import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('due dialog typing', () => {
  it('opens without typing when the screen opens it without typing', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      isTyping: false,
      due: { date: '2026-12-20', time: '08:00' },
      today: '2026-12-13',
      repeat: null,
    });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: 'date' },
      context: { isTyping: false, draft: '2026-12-20', timeDraft: '08:00' },
    });
  });

  it('starts typing when the pencil is pressed and keeps the drafts', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      isTyping: false,
      due: { date: '2026-12-20', time: '08:00' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'typingStarted' });

    expect(actor.getSnapshot().context).toMatchObject({
      isTyping: true,
      draft: '2026-12-20',
      timeDraft: '08:00',
    });
  });

  it('opens without typing again after typing started and the dialog closed', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      isTyping: false,
      due: { date: '', time: '' },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'typingStarted' });
    actor.send({ type: 'dismissed' });
    actor.send({
      type: 'opened',
      isTyping: false,
      due: { date: '', time: '' },
      today: '2026-12-13',
      repeat: null,
    });

    expect(actor.getSnapshot().context.isTyping).toBe(false);
  });
});
