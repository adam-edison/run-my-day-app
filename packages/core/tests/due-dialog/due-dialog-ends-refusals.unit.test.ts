import { describe, expect, it } from 'vitest';

import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('repeat ends that the due date dialog refuses', () => {
  it('refuses a count of 1 because the task would never come due again', () => {
    const { actor, effects } = startDueDialog();
    const due = { date: '2026-12-14', time: '' };
    const settings = { today: '2026-12-14', firstDayOfWeek: 'monday' } as const;

    actor.send({ type: 'opened', field: 'date', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'endsChosen', choice: 'afterCount' });
    actor.send({ type: 'endCountChanged', count: '1' });
    actor.send({ type: 'setPressed', due, repeat: null, ...settings });

    expect(actor.getSnapshot().context.endsError).toBe('This task would never come due again.');
    expect(actor.getSnapshot().matches('open')).toBe(true);
    expect(effects.setDue).not.toHaveBeenCalled();
  });

  it('refuses an end date before the due date', () => {
    const { actor, effects } = startDueDialog();
    const due = { date: '2026-12-14', time: '' };
    const settings = { today: '2026-12-14', firstDayOfWeek: 'monday' } as const;

    actor.send({ type: 'opened', field: 'date', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'endsChosen', choice: 'onDate' });
    actor.send({ type: 'endDateChanged', date: '2026-12-13' });
    actor.send({ type: 'setPressed', due, repeat: null, ...settings });

    expect(actor.getSnapshot().context.endsError).toBe('Choose an end date after the due date.');
    expect(effects.setDue).not.toHaveBeenCalled();
  });

  it('refuses a weekly end date that allows no due date after the current one', () => {
    const { actor, effects } = startDueDialog();
    const due = { date: '2026-12-14', time: '' };
    const settings = { today: '2026-12-14', firstDayOfWeek: 'monday' } as const;

    actor.send({ type: 'opened', field: 'date', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'weekly' });
    actor.send({ type: 'endsChosen', choice: 'onDate' });
    actor.send({ type: 'endDateChanged', date: '2026-12-20' });
    actor.send({ type: 'setPressed', due, repeat: null, ...settings });

    expect(actor.getSnapshot().context.endsError).toBe('This task would never come due again.');
    expect(effects.setDue).not.toHaveBeenCalled();
  });

  it('asks for an end date when End by a date has none', () => {
    const { actor, effects } = startDueDialog();
    const due = { date: '2026-12-14', time: '' };
    const settings = { today: '2026-12-14', firstDayOfWeek: 'monday' } as const;

    actor.send({ type: 'opened', field: 'date', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'endsChosen', choice: 'onDate' });
    actor.send({ type: 'setPressed', due, repeat: null, ...settings });

    expect(actor.getSnapshot().context.endsError).toBe(
      'Enter the end date as year-month-day, such as 2026-12-18.'
    );
    expect(effects.setDue).not.toHaveBeenCalled();
  });

  it('refuses a due date moved past the end date that the repeat already has', () => {
    const { actor, effects } = startDueDialog();
    const repeat = {
      type: 'dueDates' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'onDate' as const, date: '2026-12-18' },
    };
    const due = { date: '2026-12-14', time: '' };

    actor.send({ type: 'opened', field: 'date', due, repeat, today: '2026-12-14' });
    actor.send({ type: 'draftChanged', draft: '2026-12-19' });
    actor.send({ type: 'setPressed', due, repeat, today: '2026-12-14', firstDayOfWeek: 'monday' });

    expect(actor.getSnapshot().context.endsError).toBe('Choose an end date after the due date.');
    expect(effects.setDue).not.toHaveBeenCalled();
  });

  it('clears the end date error when a date shortcut is chosen', () => {
    const { actor } = startDueDialog();
    const due = { date: '2026-12-14', time: '' };
    const settings = { today: '2026-12-14', firstDayOfWeek: 'monday' } as const;

    actor.send({ type: 'opened', field: 'date', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'endsChosen', choice: 'onDate' });
    actor.send({ type: 'endDateChanged', date: '2026-12-13' });
    actor.send({ type: 'setPressed', due, repeat: null, ...settings });
    actor.send({ type: 'shortcutChosen', shortcut: 'tomorrow', today: '2026-12-14' });

    expect(actor.getSnapshot().context.endsError).toBeNull();
  });

  it('sets a repeat on its last time when its unchanged count is chosen again', () => {
    const { actor, effects } = startDueDialog();
    const repeat = {
      type: 'dueDates' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'afterCount' as const, count: 1 },
    };
    const due = { date: '2026-12-15', time: '' };

    actor.send({ type: 'opened', field: 'date', due, repeat, today: '2026-12-14' });
    actor.send({ type: 'endsChosen', choice: 'afterCount' });
    actor.send({ type: 'setPressed', due, repeat, today: '2026-12-14', firstDayOfWeek: 'monday' });

    expect(effects.setDue).toHaveBeenCalledWith(due, repeat);
  });
});
