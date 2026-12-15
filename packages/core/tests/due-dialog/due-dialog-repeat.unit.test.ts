import { describe, expect, it } from 'vitest';

import { toShownPreset } from '../../src/due-dialog/due-dialog';
import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('repeat preset in the due date dialog', () => {
  it('shows the preset that matches the repeat of the due date', () => {
    const { actor } = startDueDialog();
    const repeat = {
      type: 'dueDates' as const,
      rule: { frequency: 'weekly' as const, interval: 1, days: ['monday' as const] },
      ends: { type: 'never' as const },
    };

    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '2026-12-14', time: '' },
      repeat,
      today: '2026-12-14',
    });

    expect(toShownPreset(actor.getSnapshot().context)).toBe('weekly');
  });

  it('sets the chosen preset with the due date when Set date is pressed', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '', time: '' },
      repeat: null,
      today: '2026-12-14',
    });
    actor.send({ type: 'draftChanged', draft: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'weekly' });
    actor.send({
      type: 'setPressed',
      due: { date: '', time: '' },
      repeat: null,
      today: '2026-12-14',
      firstDayOfWeek: 'monday',
    });

    expect(effects.setDue).toHaveBeenCalledWith(
      { date: '2026-12-14', time: '' },
      {
        type: 'dueDates',
        rule: { frequency: 'weekly', interval: 1, days: ['monday'] },
        ends: { type: 'never' },
      }
    );
  });

  it('sets nothing when the dialog closes after a preset is chosen', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '2026-12-14', time: '' },
      repeat: null,
      today: '2026-12-14',
    });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'dismissed' });

    expect(effects.setDue).not.toHaveBeenCalled();
  });

  it('removes the repeat when the repeat is removed before Set date', () => {
    const { actor, effects } = startDueDialog();
    const repeat = {
      type: 'dueDates' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'never' as const },
    };

    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '2026-12-14', time: '' },
      repeat,
      today: '2026-12-14',
    });
    actor.send({ type: 'presetChosen', preset: 'none' });
    actor.send({
      type: 'setPressed',
      due: { date: '2026-12-14', time: '' },
      repeat,
      today: '2026-12-14',
      firstDayOfWeek: 'monday',
    });

    expect(effects.setDue).toHaveBeenCalledWith({ date: '2026-12-14', time: '' }, null);
  });

  it('keeps the chosen days and shows the repeat as custom when only the due date moves', () => {
    const { actor, effects } = startDueDialog();
    const repeat = {
      type: 'dueDates' as const,
      rule: { frequency: 'weekly' as const, interval: 1, days: ['monday' as const] },
      ends: { type: 'never' as const },
    };

    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '2026-12-14', time: '' },
      repeat,
      today: '2026-12-14',
    });
    actor.send({ type: 'draftChanged', draft: '2026-12-16' });
    const shownPreset = toShownPreset(actor.getSnapshot().context);
    actor.send({
      type: 'setPressed',
      due: { date: '2026-12-14', time: '' },
      repeat,
      today: '2026-12-14',
      firstDayOfWeek: 'monday',
    });

    expect(shownPreset).toBe('custom');
    expect(effects.setDue).toHaveBeenCalledWith({ date: '2026-12-16', time: '' }, repeat);
  });

  it('fills the chosen preset in from the new due date', () => {
    const { actor, effects } = startDueDialog();
    const repeat = {
      type: 'dueDates' as const,
      rule: { frequency: 'monthly' as const, interval: 1, on: { type: 'day' as const, day: 31 } },
      ends: { type: 'afterCount' as const, count: 3 },
    };

    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '2027-03-31', time: '' },
      repeat,
      today: '2026-12-14',
    });
    actor.send({ type: 'draftChanged', draft: '2027-04-30' });
    actor.send({ type: 'presetChosen', preset: 'monthly' });
    actor.send({
      type: 'setPressed',
      due: { date: '2027-03-31', time: '' },
      repeat,
      today: '2026-12-14',
      firstDayOfWeek: 'monday',
    });

    expect(effects.setDue).toHaveBeenCalledWith(
      { date: '2027-04-30', time: '' },
      {
        type: 'dueDates',
        rule: { frequency: 'monthly', interval: 1, on: { type: 'day', day: 30 } },
        ends: { type: 'afterCount', count: 3 },
      }
    );
  });

  it('sets daily and every weekday from a Monday due date', () => {
    const { actor, effects } = startDueDialog();
    const due = { date: '2026-12-14', time: '' };
    const settings = { today: '2026-12-14', firstDayOfWeek: 'monday' } as const;

    actor.send({ type: 'opened', field: 'date', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'setPressed', due, repeat: null, ...settings });
    actor.send({ type: 'opened', field: 'date', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'weekdays' });
    actor.send({ type: 'setPressed', due, repeat: null, ...settings });

    expect(effects.setDue.mock.calls.map(([, repeat]) => repeat)).toEqual([
      {
        type: 'dueDates',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
      {
        type: 'dueDates',
        rule: {
          frequency: 'weekly',
          interval: 1,
          days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
        },
        ends: { type: 'never' },
      },
    ]);
  });

  it('sets no repeat when a preset is chosen and the due date is emptied', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '2026-12-14', time: '' },
      repeat: null,
      today: '2026-12-14',
    });
    actor.send({ type: 'presetChosen', preset: 'weekly' });
    actor.send({ type: 'draftChanged', draft: '' });
    actor.send({
      type: 'setPressed',
      due: { date: '2026-12-14', time: '' },
      repeat: null,
      today: '2026-12-14',
      firstDayOfWeek: 'monday',
    });

    expect(effects.setDue).toHaveBeenCalledWith({ date: '', time: '' }, null);
  });
});
