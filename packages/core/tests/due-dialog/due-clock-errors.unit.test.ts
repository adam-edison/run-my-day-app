import { describe, expect, it } from 'vitest';

import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('due dialog clock choices, errors, and closed clock', () => {
  it('replaces a typed 10:30 with 12:00 when hour 12 is chosen', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-20', time: '', isOptional: false },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'timeChanged', time: '10:30' });
    actor.send({ type: 'clockOpened' });
    actor.send({ type: 'hourChosen', hour: 12 });

    expect(actor.getSnapshot().context.timeDraft).toBe('12:00');
  });

  it('clears the time error when an hour is chosen', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-20', time: '', isOptional: false },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'timeChanged', time: '25:99' });
    actor.send({
      type: 'setPressed',
      repeat: null,
    });
    actor.send({ type: 'clockOpened' });
    actor.send({ type: 'hourChosen', hour: 6 });

    expect(actor.getSnapshot().context).toMatchObject({ timeDraft: '06:00', timeError: null });
  });

  it('brings back the typed time and its error when the clock closes without Set time', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-20', time: '', isOptional: false },
      today: '2026-12-13',
      repeat: null,
    });
    actor.send({ type: 'timeChanged', time: '2570' });
    actor.send({
      type: 'setPressed',
      repeat: null,
    });
    actor.send({ type: 'clockOpened' });
    actor.send({ type: 'hourChosen', hour: 6 });
    actor.send({ type: 'clockClosed' });

    expect(actor.getSnapshot().context).toMatchObject({
      timeDraft: '2570',
      timeError: 'Enter a time, such as 17:00, 1700, 5 PM, or 5p.',
    });
  });

  it('does not change the time when an hour is chosen while the clock is closed', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-20', time: '', isOptional: false },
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
