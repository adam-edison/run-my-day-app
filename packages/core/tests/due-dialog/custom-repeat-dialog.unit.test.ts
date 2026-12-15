import { describe, expect, it } from 'vitest';

import { isEndsShown, toCustomBoxText } from '../../src/due-dialog/due-dialog';
import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

const byDueDates = { type: 'dueDates' as const, ifMissed: 'oweAll' as const };

describe('custom repeat page in the due date dialog', () => {
  it('opens the custom page at every 1 day by due dates when the task has no repeat', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2027-01-14', time: '', isOptional: false },
      repeat: null,
      today: '2026-12-15',
    });
    actor.send({ type: 'customChosen', today: '2026-12-15' });

    expect(actor.getSnapshot().matches({ open: 'custom' })).toBe(true);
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

  it('sets every 2 weeks on Tuesday and Thursday with Set date after the back arrow', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2027-01-14', time: '', isOptional: false },
      repeat: null,
      today: '2026-12-15',
    });
    actor.send({ type: 'customChosen', today: '2026-12-15' });
    const page = actor.getSnapshot().children.customRepeat;
    page?.send({ type: 'intervalChanged', interval: '2' });
    page?.send({ type: 'unitChosen', unit: 'weeks' });
    page?.send({ type: 'dayToggled', day: 'tuesday' });
    page?.send({ type: 'backPressed' });
    const boxText = toCustomBoxText(actor.getSnapshot().context);
    actor.send({ type: 'setPressed', repeat: null, today: '2026-12-15', firstDayOfWeek: 'monday' });

    expect(boxText).toBe('Every 2 weeks on Tuesday and Thursday');
    expect(effects.setDue).toHaveBeenCalledWith(
      { date: '2027-01-14', time: '', isOptional: false },
      {
        ...byDueDates,
        rule: { frequency: 'weekly', interval: 2, days: ['tuesday', 'thursday'] },
        ends: { type: 'never' },
      }
    );
  });

  it.each([
    ['day' as const, { type: 'day', day: 14 }],
    ['position' as const, { type: 'position', position: 2, day: 'thursday' }],
    ['lastDay' as const, { type: 'lastDay' }],
  ])('sets a monthly repeat on the %s choice from the due date', (monthlyOn, on) => {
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
    page?.send({ type: 'monthlyOnChosen', monthlyOn });
    page?.send({ type: 'backPressed' });
    actor.send({ type: 'setPressed', repeat: null, today: '2026-12-15', firstDayOfWeek: 'monday' });

    expect(effects.setDue).toHaveBeenCalledWith(
      { date: '2027-01-14', time: '', isOptional: false },
      {
        ...byDueDates,
        rule: { frequency: 'monthly', interval: 1, on },
        ends: { type: 'never' },
      }
    );
  });

  it('sets a yearly repeat on the due date month and day', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2027-01-14', time: '', isOptional: false },
      repeat: null,
      today: '2026-12-15',
    });
    actor.send({ type: 'customChosen', today: '2026-12-15' });
    const page = actor.getSnapshot().children.customRepeat;
    page?.send({ type: 'unitChosen', unit: 'years' });
    page?.send({ type: 'backPressed' });
    actor.send({ type: 'setPressed', repeat: null, today: '2026-12-15', firstDayOfWeek: 'monday' });

    expect(effects.setDue).toHaveBeenCalledWith(
      { date: '2027-01-14', time: '', isOptional: false },
      {
        ...byDueDates,
        rule: { frequency: 'yearly', interval: 1, month: 1, day: 14 },
        ends: { type: 'never' },
      }
    );
  });

  it('keeps the stored end on a repeat by completion date', () => {
    const { actor, effects } = startDueDialog();
    const repeat = {
      ...byDueDates,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'afterCount' as const, count: 10, completedCount: 0 },
    };

    actor.send({
      type: 'opened',
      due: { date: '2027-01-14', time: '', isOptional: false },
      repeat,
      today: '2026-12-15',
    });
    actor.send({ type: 'customChosen', today: '2026-12-15' });
    const page = actor.getSnapshot().children.customRepeat;
    page?.send({ type: 'typeChosen', repeatType: 'completionDate' });
    page?.send({ type: 'intervalChanged', interval: '3' });
    page?.send({ type: 'backPressed' });
    actor.send({ type: 'setPressed', repeat, today: '2026-12-15', firstDayOfWeek: 'monday' });

    expect(effects.setDue).toHaveBeenCalledWith(
      { date: '2027-01-14', time: '', isOptional: false },
      {
        type: 'completionDate',
        interval: 3,
        unit: 'days',
        ends: { type: 'afterCount', count: 10, completedCount: 0 },
      }
    );
  });

  it('hides the Repeat ends box for specific dates and sets the chosen dates', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2027-01-14', time: '', isOptional: false },
      repeat: null,
      today: '2026-12-15',
    });
    actor.send({ type: 'customChosen', today: '2026-12-15' });
    const page = actor.getSnapshot().children.customRepeat;
    page?.send({ type: 'typeChosen', repeatType: 'specificDates' });
    page?.send({ type: 'dateToggled', date: '2027-02-03' });
    page?.send({ type: 'dateToggled', date: '2027-01-20' });
    page?.send({ type: 'backPressed' });
    const isEndsBoxShown = isEndsShown(actor.getSnapshot().context);
    actor.send({ type: 'setPressed', repeat: null, today: '2026-12-15', firstDayOfWeek: 'monday' });

    expect(isEndsBoxShown).toBe(false);
    expect(effects.setDue).toHaveBeenCalledWith(
      { date: '2027-01-14', time: '', isOptional: false },
      { type: 'specificDates', dates: ['2027-01-20', '2027-02-03'] }
    );
  });

  it('starts the custom page from a stored repeat that matches no preset', () => {
    const { actor } = startDueDialog();
    const repeat = {
      ...byDueDates,
      rule: { frequency: 'weekly' as const, interval: 2, days: ['friday' as const] },
      ends: { type: 'never' as const },
    };

    actor.send({
      type: 'opened',
      due: { date: '2027-01-14', time: '', isOptional: false },
      repeat,
      today: '2026-12-15',
    });
    actor.send({ type: 'customChosen', today: '2026-12-15' });

    expect(actor.getSnapshot().children.customRepeat?.getSnapshot().context.draft).toMatchObject({
      interval: '2',
      unit: 'weeks',
      days: ['friday'],
    });
  });

  it('sets no repeat when the due date is cleared', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2027-01-14', time: '', isOptional: false },
      repeat: null,
      today: '2026-12-15',
    });
    actor.send({ type: 'draftChanged', draft: '' });
    actor.send({ type: 'customChosen', today: '2026-12-15' });
    actor.getSnapshot().children.customRepeat?.send({ type: 'backPressed' });
    actor.send({ type: 'setPressed', repeat: null, today: '2026-12-15', firstDayOfWeek: 'monday' });

    expect(effects.setDue).toHaveBeenCalledWith({ date: '', time: '', isOptional: false }, null);
  });

  it('sets nothing when the dialog closes after a custom repeat', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2027-01-14', time: '', isOptional: false },
      repeat: null,
      today: '2026-12-15',
    });
    actor.send({ type: 'customChosen', today: '2026-12-15' });
    actor.getSnapshot().children.customRepeat?.send({ type: 'backPressed' });
    actor.send({ type: 'dismissed' });

    expect(effects.setDue).not.toHaveBeenCalled();
  });
});
