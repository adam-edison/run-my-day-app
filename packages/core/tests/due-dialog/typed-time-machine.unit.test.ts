import { describe, expect, it } from 'vitest';

import { toDueHereText } from '../../src/due-dialog/due-dialog';
import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';
import { toZoneMoment } from '../_fixtures/task/zone-moment';

const dated = { date: '2026-12-20', time: '', isOptional: false };
const today = '2026-12-13';

describe('a short form in the time field of the due dialog', () => {
  it('stays 134p while it is typed, and becomes 13:34 when the field is left', () => {
    const { actor } = startDueDialog();

    actor.send({ type: 'opened', due: dated, repeat: null, today });
    actor.send({ type: 'timeChanged', time: '134p' });
    expect(actor.getSnapshot().context.timeDraft).toBe('134p');
    actor.send({ type: 'timeLeft' });

    expect(actor.getSnapshot().context.timeDraft).toBe('13:34');
  });

  it('sets 13:34 when Set date is pressed after 134p', () => {
    const { actor, effects } = startDueDialog();

    actor.send({ type: 'opened', due: dated, repeat: null, today });
    actor.send({ type: 'timeChanged', time: '134p' });
    actor.send({ type: 'setPressed', repeat: null });

    expect(effects.setDue).toHaveBeenCalledWith({ ...dated, time: '13:34' }, null);
  });

  it('keeps 2570 without an error when the field is left, and refuses it on Set date', () => {
    const { actor, effects } = startDueDialog();

    actor.send({ type: 'opened', due: dated, repeat: null, today });
    actor.send({ type: 'timeChanged', time: '2570' });
    actor.send({ type: 'timeLeft' });
    expect(actor.getSnapshot().context).toMatchObject({ timeDraft: '2570', timeError: null });
    actor.send({ type: 'setPressed', repeat: null });

    expect(actor.getSnapshot().context).toMatchObject({
      timeDraft: '2570',
      timeError: 'Enter a time, such as 17:00, 1700, 5 PM, or 5p.',
    });
    expect(effects.setDue).not.toHaveBeenCalled();
  });

  it('shows 930 as 09:30 with "Set the due date first." when Set date is pressed without a date', () => {
    const { actor, effects } = startDueDialog();

    actor.send({ type: 'opened', due: { ...dated, date: '' }, repeat: null, today });
    actor.send({ type: 'timeChanged', time: '930' });
    actor.send({ type: 'setPressed', repeat: null });

    expect(actor.getSnapshot().context).toMatchObject({
      timeDraft: '09:30',
      timeError: 'Set the due date first.',
    });
    expect(effects.setDue).not.toHaveBeenCalled();
  });

  it('opens the clock on 13:34 after 134p, so that a new minute keeps hour 13', () => {
    const { actor } = startDueDialog();

    actor.send({ type: 'opened', due: dated, repeat: null, today });
    actor.send({ type: 'timeChanged', time: '134p' });
    actor.send({ type: 'clockOpened' });
    expect(actor.getSnapshot().context.timeDraft).toBe('13:34');
    actor.send({ type: 'minuteModeChosen' });
    actor.send({ type: 'minuteChosen', minute: 50 });

    expect(actor.getSnapshot().context.timeDraft).toBe('13:50');
  });

  it('keeps the time zone of the task, and names the time where you are for 930', () => {
    const { actor, effects } = startDueDialog();
    const due = { ...dated, time: '01:00', timeZone: 'Asia/Tokyo' };
    const inLondon = toZoneMoment('Europe/London', '2026-12-13T12:00:00.000Z');

    actor.send({ type: 'opened', due, repeat: null, today });
    actor.send({ type: 'timeChanged', time: '930' });
    expect(toDueHereText(actor.getSnapshot().context, inLondon)).toBe('00:30 in London');
    actor.send({ type: 'setPressed', repeat: null });

    expect(effects.setDue).toHaveBeenCalledWith({ ...due, time: '09:30' }, null);
  });
});
