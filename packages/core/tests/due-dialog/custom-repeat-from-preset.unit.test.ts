import { describe, expect, it } from 'vitest';

import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('the custom repeat page opened after a preset', () => {
  it.each([
    [
      'daily' as const,
      { interval: '1', unit: 'days', skipWeekends: false, days: [], monthlyOn: 'day' },
    ],
    [
      'weekly' as const,
      { interval: '1', unit: 'weeks', skipWeekends: false, days: ['thursday'], monthlyOn: 'day' },
    ],
    [
      'weekdays' as const,
      {
        interval: '1',
        unit: 'weeks',
        skipWeekends: false,
        days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
        monthlyOn: 'day',
      },
    ],
    [
      'monthly' as const,
      { interval: '1', unit: 'months', skipWeekends: false, days: [], monthlyOn: 'day' },
    ],
    [
      'yearly' as const,
      { interval: '1', unit: 'years', skipWeekends: false, days: [], monthlyOn: 'day' },
    ],
  ])('fills the custom fields from the %s preset on Thursday, January 14', (preset, fields) => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2027-01-14', time: '', isOptional: false },
      repeat: null,
      today: '2026-12-15',
    });
    actor.send({ type: 'presetChosen', preset });
    actor.send({ type: 'customChosen' });

    expect(actor.getSnapshot().children.customRepeat?.getSnapshot().context.draft).toEqual({
      type: 'dueDates',
      ...fields,
      dates: [],
    });
  });

  it('fills the custom fields from the saved weekly repeat on Monday when the dialog opens', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-14', time: '', isOptional: false },
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'weekly', interval: 1, days: ['monday'] },
        ends: { type: 'never' },
      },
      today: '2026-12-14',
    });
    actor.send({ type: 'customChosen' });

    expect(actor.getSnapshot().children.customRepeat?.getSnapshot().context.draft).toEqual({
      type: 'dueDates',
      interval: '1',
      unit: 'weeks',
      skipWeekends: false,
      days: ['monday'],
      monthlyOn: 'day',
      dates: [],
    });
  });

  it('starts from Weekly on Thursday, not the earlier every 2 days draft, when Weekly comes after the first Custom', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2027-01-14', time: '', isOptional: false },
      repeat: null,
      today: '2026-12-15',
    });
    actor.send({ type: 'customChosen' });
    actor.getSnapshot().children.customRepeat?.send({ type: 'intervalChanged', interval: '2' });
    actor.getSnapshot().children.customRepeat?.send({ type: 'backPressed' });
    actor.send({ type: 'presetChosen', preset: 'weekly' });
    actor.send({ type: 'customChosen' });

    expect(actor.getSnapshot().children.customRepeat?.getSnapshot().context.draft).toEqual({
      type: 'dueDates',
      interval: '1',
      unit: 'weeks',
      skipWeekends: false,
      days: ['thursday'],
      monthlyOn: 'day',
      dates: [],
    });
  });

  it('opens at every 1 day when Does not repeat comes before Custom', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2027-01-14', time: '', isOptional: false },
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'monthly', interval: 1, on: { type: 'day', day: 14 } },
        ends: { type: 'never' },
      },
      today: '2026-12-15',
    });
    actor.send({ type: 'presetChosen', preset: 'none' });
    actor.send({ type: 'customChosen' });

    expect(actor.getSnapshot().children.customRepeat?.getSnapshot().context.draft).toEqual({
      type: 'dueDates',
      interval: '1',
      unit: 'days',
      skipWeekends: false,
      days: [],
      monthlyOn: 'day',
      dates: [],
    });
  });
});
