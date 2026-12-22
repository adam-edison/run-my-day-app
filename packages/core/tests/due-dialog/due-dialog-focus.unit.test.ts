import { describe, expect, it } from 'vitest';

import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('due dialog focus', () => {
  it('reopens when the row that opened it is pressed again', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-20', time: '', isOptional: false },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'dismissed' });
    actor.send({
      type: 'opened',
      due: { date: '2026-12-20', time: '', isOptional: false },
      today: '2026-12-13',
      repeat: null,
    });

    expect(actor.getSnapshot()).toMatchObject({
      value: { open: 'date' },
      context: { draft: '2026-12-20' },
    });
  });
});
