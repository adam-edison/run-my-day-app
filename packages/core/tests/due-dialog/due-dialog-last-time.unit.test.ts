import { describe, expect, it } from 'vitest';

import { isLastTimeChosen } from '../../src/due-dialog/due-dialog';
import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';
import { toZoneMoment } from '../_fixtures/task/zone-moment';

describe('the last time in the due date dialog', () => {
  it('finds the last time for a count of 1 and sets the repeat', () => {
    const { actor, effects } = startDueDialog();
    const due = { date: '2026-12-14', time: '', isOptional: false };
    const settings = { moment: toZoneMoment('UTC', '2026-12-14T12:00:00.000Z') };

    actor.send({ type: 'opened', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'endsChosen', choice: 'afterCount', today: '2026-12-14' });
    actor.send({ type: 'endCountChanged', count: '1' });
    actor.send({ type: 'endCountSet' });
    const isLast = isLastTimeChosen(actor.getSnapshot().context, settings);
    actor.send({ type: 'setPressed', repeat: null });

    expect(isLast).toBe(true);
    expect(effects.setDue).toHaveBeenCalledWith(due, {
      type: 'dueDates',
      ifMissed: 'oweAll',
      rule: { frequency: 'daily', interval: 1, skipWeekends: false },
      ends: { type: 'afterCount', count: 1, completedCount: 0 },
    });
  });

  it('finds no last time for a count of 2', () => {
    const { actor } = startDueDialog();
    const due = { date: '2026-12-14', time: '', isOptional: false };
    const settings = { moment: toZoneMoment('UTC', '2026-12-14T12:00:00.000Z') };

    actor.send({ type: 'opened', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'endsChosen', choice: 'afterCount', today: '2026-12-14' });
    actor.send({ type: 'endCountChanged', count: '2' });
    actor.send({ type: 'endCountSet' });

    expect(isLastTimeChosen(actor.getSnapshot().context, settings)).toBe(false);
  });

  it('finds the last time for a weekly end date before the next due date and sets the repeat', () => {
    const { actor, effects } = startDueDialog();
    const due = { date: '2026-12-14', time: '', isOptional: false };
    const settings = { moment: toZoneMoment('UTC', '2026-12-14T12:00:00.000Z') };

    actor.send({ type: 'opened', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'weekly' });
    actor.send({ type: 'endsChosen', choice: 'onDate', today: '2026-12-14' });
    actor.send({ type: 'endDatePressed', date: '2026-12-20' });
    const isLast = isLastTimeChosen(actor.getSnapshot().context, settings);
    actor.send({ type: 'setPressed', repeat: null });

    expect(isLast).toBe(true);
    expect(effects.setDue).toHaveBeenCalledWith(due, {
      type: 'dueDates',
      ifMissed: 'oweAll',
      rule: { frequency: 'weekly', interval: 1, days: ['monday'] },
      ends: { type: 'onDate', date: '2026-12-20' },
    });
  });

  it('finds the last time when the due date moves to the end date and sets the moved date', () => {
    const { actor, effects } = startDueDialog();
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'onDate' as const, date: '2026-12-17' },
    };
    const due = { date: '2026-12-16', time: '', isOptional: false };
    const settings = { moment: toZoneMoment('UTC', '2026-12-15T12:00:00.000Z') };

    actor.send({ type: 'opened', due, repeat, today: '2026-12-15' });
    const isLastBefore = isLastTimeChosen(actor.getSnapshot().context, settings);
    actor.send({ type: 'draftChanged', draft: '2026-12-17' });
    const isLastAfter = isLastTimeChosen(actor.getSnapshot().context, settings);
    actor.send({ type: 'setPressed', repeat });

    expect([isLastBefore, isLastAfter]).toEqual([false, true]);
    expect(effects.setDue).toHaveBeenCalledWith(
      { date: '2026-12-17', time: '', isOptional: false },
      repeat
    );
  });

  it('finds the last time when a weekly preset passes the end date and sets the weekly repeat', () => {
    const { actor, effects } = startDueDialog();
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'onDate' as const, date: '2026-12-17' },
    };
    const due = { date: '2026-12-16', time: '', isOptional: false };
    const settings = { moment: toZoneMoment('UTC', '2026-12-15T12:00:00.000Z') };

    actor.send({ type: 'opened', due, repeat, today: '2026-12-15' });
    actor.send({ type: 'presetChosen', preset: 'weekly' });
    const isLast = isLastTimeChosen(actor.getSnapshot().context, settings);
    actor.send({ type: 'setPressed', repeat });

    expect(isLast).toBe(true);
    expect(effects.setDue).toHaveBeenCalledWith(due, {
      type: 'dueDates',
      ifMissed: 'oweAll',
      rule: { frequency: 'weekly', interval: 1, days: ['wednesday'] },
      ends: { type: 'onDate', date: '2026-12-17' },
    });
  });

  it('finds the last time for a repeat already on its last time and sets a moved due date', () => {
    const { actor, effects } = startDueDialog();
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'afterCount' as const, count: 1, completedCount: 0 },
    };
    const due = { date: '2026-12-15', time: '', isOptional: false };
    const settings = { moment: toZoneMoment('UTC', '2026-12-14T12:00:00.000Z') };

    actor.send({ type: 'opened', due, repeat, today: '2026-12-14' });
    actor.send({ type: 'draftChanged', draft: '2026-12-16' });
    const isLast = isLastTimeChosen(actor.getSnapshot().context, settings);
    actor.send({ type: 'setPressed', repeat });

    expect(isLast).toBe(true);
    expect(effects.setDue).toHaveBeenCalledWith(
      { date: '2026-12-16', time: '', isOptional: false },
      repeat
    );
  });
});
