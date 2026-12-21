import { describe, expect, it } from 'vitest';

import { isIfMissedShown } from '../../src/due-dialog/due-dialog';
import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('optional and if missed in the due date dialog', () => {
  it('sets an optional due date', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-14', time: '18:00', isOptional: false },
      repeat: null,
      today: '2026-12-14',
    });
    actor.send({ type: 'optionalSwitched', isOptional: true });
    actor.send({ type: 'setPressed', repeat: null, today: '2026-12-14', firstDayOfWeek: 'monday' });

    expect(effects.setDue).toHaveBeenCalledWith(
      { date: '2026-12-14', time: '18:00', isOptional: true },
      null
    );
  });

  it('sets Stay overdue on a daily repeat, and keeps it when the preset changes to weekly', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-14', time: '', isOptional: false },
      repeat: null,
      today: '2026-12-14',
    });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'ifMissedChosen', ifMissed: 'stayOverdue' });
    actor.send({ type: 'presetChosen', preset: 'weekly' });
    actor.send({ type: 'setPressed', repeat: null, today: '2026-12-14', firstDayOfWeek: 'monday' });

    expect(effects.setDue).toHaveBeenCalledWith(
      { date: '2026-12-14', time: '', isOptional: false },
      {
        type: 'dueDates',
        rule: { frequency: 'weekly', interval: 1, days: ['monday'] },
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      }
    );
  });

  it('shows If missed only for a repeat by due dates on a due date that is not optional', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-14', time: '', isOptional: false },
      repeat: null,
      today: '2026-12-14',
    });
    const withoutRepeat = isIfMissedShown(actor.getSnapshot().context);
    actor.send({ type: 'presetChosen', preset: 'daily' });
    const daily = isIfMissedShown(actor.getSnapshot().context);
    actor.send({ type: 'optionalSwitched', isOptional: true });
    const optionalDaily = isIfMissedShown(actor.getSnapshot().context);

    expect([withoutRepeat, daily, optionalDaily]).toEqual([false, true, false]);
  });
});
