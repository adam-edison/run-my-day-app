import { describe, expect, it } from 'vitest';

import { isMissedShown, toShownMissedSetting } from '../../src/due-dialog/due-dialog';
import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('the setting for a missed due date in the due date dialog', () => {
  it('sets "Move it to the next day" on a one-time task', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-14', time: '18:00', isOptional: false },
      repeat: null,
      today: '2026-12-14',
    });
    actor.send({ type: 'missedChosen', choice: 'moveToNextDay' });
    actor.send({ type: 'setPressed', repeat: null, today: '2026-12-14', firstDayOfWeek: 'monday' });

    expect(effects.setDue).toHaveBeenCalledWith(
      { date: '2026-12-14', time: '18:00', isOptional: true },
      null
    );
  });

  it('sets "Keep just one" on a daily repeat, and keeps it when the preset changes to weekly', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-14', time: '', isOptional: false },
      repeat: null,
      today: '2026-12-14',
    });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'missedChosen', choice: 'keepOne' });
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

  it('is hidden without a due date, and hidden again when the due date is cleared', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '', time: '', isOptional: false },
      repeat: null,
      today: '2026-12-14',
    });
    const withoutDate = isMissedShown(actor.getSnapshot().context);
    actor.send({ type: 'shortcutChosen', shortcut: 'tomorrow', today: '2026-12-14' });
    const withDate = isMissedShown(actor.getSnapshot().context);
    actor.send({ type: 'dateCleared' });
    const cleared = isMissedShown(actor.getSnapshot().context);

    expect([withoutDate, withDate, cleared]).toEqual([false, true, false]);
  });

  it('changes "Keep just one" to "Keep it overdue" when the repeat is removed, and back when a repeat is chosen again', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-14', time: '', isOptional: false },
      repeat: {
        type: 'dueDates',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      },
      today: '2026-12-14',
    });
    const daily = toShownMissedSetting(actor.getSnapshot().context);
    actor.send({ type: 'presetChosen', preset: 'none' });
    const oneTime = toShownMissedSetting(actor.getSnapshot().context);
    actor.send({ type: 'presetChosen', preset: 'weekly' });
    const weekly = toShownMissedSetting(actor.getSnapshot().context);

    expect([daily, oneTime, weekly].map(setting => setting.chosen.label)).toEqual([
      'Keep just one',
      'Keep it overdue',
      'Keep just one',
    ]);
  });

  it('changes "Keep just one" to "Keep them all" for specific dates, and back when a daily repeat is chosen again', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-14', time: '', isOptional: false },
      repeat: {
        type: 'dueDates',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      },
      today: '2026-12-14',
    });
    actor.send({ type: 'customChosen' });
    const page = actor.getSnapshot().children.customRepeat;
    page?.send({ type: 'typeChosen', repeatType: 'specificDates' });
    page?.send({ type: 'dateToggled', date: '2026-12-20' });
    page?.send({ type: 'repeatSet' });
    const specificDates = toShownMissedSetting(actor.getSnapshot().context);
    actor.send({ type: 'presetChosen', preset: 'daily' });
    const daily = toShownMissedSetting(actor.getSnapshot().context);

    expect([specificDates.chosen.label, daily.chosen.label]).toEqual([
      'Keep them all',
      'Keep just one',
    ]);
  });

  it('changes a chosen "Keep it overdue" to "Keep them all", also when the task had "Keep just one" before', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-14', time: '', isOptional: true },
      repeat: {
        type: 'dueDates',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      },
      today: '2026-12-14',
    });
    actor.send({ type: 'presetChosen', preset: 'none' });
    actor.send({ type: 'missedChosen', choice: 'keepOverdue' });
    actor.send({ type: 'presetChosen', preset: 'weekly' });
    const weekly = toShownMissedSetting(actor.getSnapshot().context);

    expect(weekly.chosen.label).toBe('Keep them all');
  });

  it('names the setting by the repeat while the typed date is not a real date', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-14', time: '', isOptional: true },
      repeat: null,
      today: '2026-12-14',
    });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'draftChanged', draft: '2026-12-' });
    const setting = toShownMissedSetting(actor.getSnapshot().context);

    expect([setting.label, setting.chosen.label]).toEqual(['If you miss one', 'Skip it']);
  });
});
