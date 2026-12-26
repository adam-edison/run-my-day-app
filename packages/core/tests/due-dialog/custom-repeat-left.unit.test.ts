import { describe, expect, it } from 'vitest';

import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('the custom repeat page left without Set repeat', () => {
  it('returns to the due page, which still sets its weekly repeat', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2027-01-14', time: '', isOptional: false },
      repeat: null,
      today: '2026-12-15',
    });
    actor.send({ type: 'presetChosen', preset: 'weekly' });
    actor.send({ type: 'customChosen' });
    const page = actor.getSnapshot().children.customRepeat;
    page?.send({ type: 'intervalChanged', interval: '5' });
    actor.send({ type: 'customLeft' });
    const isOnDuePage = actor.getSnapshot().matches({ open: 'date' });
    actor.send({ type: 'setPressed', repeat: null, today: '2026-12-15', firstDayOfWeek: 'monday' });

    expect(isOnDuePage).toBe(true);
    expect(effects.setDue).toHaveBeenCalledWith(
      { date: '2027-01-14', time: '', isOptional: false },
      {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'weekly', interval: 1, days: ['thursday'] },
        ends: { type: 'never' },
      }
    );
  });
});
