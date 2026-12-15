import { describe, expect, it } from 'vitest';

import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('a custom repeat after the due date moves', () => {
  it('sets the last Friday when the 2nd Thursday was chosen and the due date moves to January 29', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2027-01-14', time: '', isOptional: false },
      repeat: null,
      today: '2026-12-15',
    });
    actor.send({ type: 'customChosen', today: '2026-12-15' });
    const page = actor.getSnapshot().children.customRepeat;
    page?.send({ type: 'unitChosen', unit: 'months' });
    page?.send({ type: 'monthlyOnChosen', monthlyOn: 'position' });
    page?.send({ type: 'backPressed' });
    actor.send({ type: 'draftChanged', draft: '2027-01-29' });
    actor.send({ type: 'setPressed', repeat: null, today: '2026-12-15', firstDayOfWeek: 'monday' });

    expect(effects.setDue).toHaveBeenCalledWith(
      { date: '2027-01-29', time: '', isOptional: false },
      {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: {
          frequency: 'monthly',
          interval: 1,
          on: { type: 'position', position: -1, day: 'friday' },
        },
        ends: { type: 'never' },
      }
    );
  });

  it('sets the 2nd Monday when the last Monday was chosen and the due date moves to January 11', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2027-01-25', time: '', isOptional: false },
      repeat: null,
      today: '2026-12-15',
    });
    actor.send({ type: 'customChosen', today: '2026-12-15' });
    const page = actor.getSnapshot().children.customRepeat;
    page?.send({ type: 'unitChosen', unit: 'months' });
    page?.send({ type: 'monthlyOnChosen', monthlyOn: 'lastPosition' });
    page?.send({ type: 'backPressed' });
    actor.send({ type: 'draftChanged', draft: '2027-01-11' });
    actor.send({ type: 'setPressed', repeat: null, today: '2026-12-15', firstDayOfWeek: 'monday' });

    expect(effects.setDue).toHaveBeenCalledWith(
      { date: '2027-01-11', time: '', isOptional: false },
      {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: {
          frequency: 'monthly',
          interval: 1,
          on: { type: 'position', position: 2, day: 'monday' },
        },
        ends: { type: 'never' },
      }
    );
  });

  it('reopens the page with the offered month choice and only the dates after the moved due date', () => {
    const { actor } = startDueDialog();
    const repeat = { type: 'specificDates' as const, dates: ['2027-01-20', '2027-01-28'] };

    actor.send({
      type: 'opened',
      due: { date: '2027-01-14', time: '', isOptional: false },
      repeat,
      today: '2026-12-15',
    });
    actor.send({ type: 'draftChanged', draft: '2027-01-25' });
    actor.send({ type: 'customChosen', today: '2026-12-15' });

    expect(actor.getSnapshot().children.customRepeat?.getSnapshot().context.draft).toMatchObject({
      type: 'specificDates',
      monthlyOn: 'day',
      dates: ['2027-01-28'],
    });
  });
});
