import { describe, expect, it } from 'vitest';

import { toShownPreset } from '../../src/due-dialog/due-dialog';
import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('choosing a repeat for a task with no due date', () => {
  it('makes "Water plants" due today when weekly is chosen with no due date', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '', time: '', isOptional: false },
      repeat: null,
      today: '2026-12-17',
    });
    actor.send({ type: 'presetChosen', preset: 'weekly' });
    const { context } = actor.getSnapshot();
    actor.send({ type: 'setPressed', repeat: null, today: '2026-12-17', firstDayOfWeek: 'monday' });

    expect([context.draft, context.month]).toEqual(['2026-12-17', '2026-12']);
    expect(effects.setDue).toHaveBeenCalledWith(
      { date: '2026-12-17', time: '', isOptional: false },
      {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'weekly', interval: 1, days: ['thursday'] },
        ends: { type: 'never' },
      }
    );
  });

  it('makes "Water plants" due on December 18 when that day starts in the open dialog before weekly is chosen', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '', time: '', isOptional: false },
      repeat: null,
      today: '2026-12-17',
    });
    actor.send({ type: 'dayStarted', today: '2026-12-18' });
    actor.send({ type: 'presetChosen', preset: 'weekly' });

    expect(actor.getSnapshot().context.draft).toBe('2026-12-18');
  });

  it('removes the repeat of "Water plants" when its due date is cleared afterward', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '', time: '', isOptional: false },
      repeat: null,
      today: '2026-12-17',
    });
    actor.send({ type: 'presetChosen', preset: 'weekly' });
    actor.send({ type: 'dateCleared' });
    actor.send({ type: 'setPressed', repeat: null, today: '2026-12-17', firstDayOfWeek: 'monday' });

    expect(effects.setDue).toHaveBeenCalledWith({ date: '', time: '', isOptional: false }, null);
  });

  it('keeps Dec 24 for "Pay rent" when monthly is chosen', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '2026-12-24', time: '', isOptional: false },
      repeat: null,
      today: '2026-12-17',
    });
    actor.send({ type: 'presetChosen', preset: 'monthly' });
    actor.send({ type: 'setPressed', repeat: null, today: '2026-12-17', firstDayOfWeek: 'monday' });

    expect(effects.setDue).toHaveBeenCalledWith(
      { date: '2026-12-24', time: '', isOptional: false },
      {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'monthly', interval: 1, on: { type: 'day', day: 24 } },
        ends: { type: 'never' },
      }
    );
  });

  it("keeps the date empty when Doesn't repeat is chosen with no due date", () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '', time: '', isOptional: false },
      repeat: null,
      today: '2026-12-17',
    });
    actor.send({ type: 'presetChosen', preset: 'none' });
    const { context } = actor.getSnapshot();

    expect([context.draft, toShownPreset(context)]).toEqual(['', 'none']);
  });

  it('makes the task due today when a custom repeat is chosen with no due date', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '', time: '', isOptional: false },
      repeat: null,
      today: '2026-12-17',
    });
    actor.send({ type: 'customChosen' });
    actor.getSnapshot().children.customRepeat?.send({ type: 'repeatSet' });

    expect(actor.getSnapshot().context.draft).toBe('2026-12-17');
  });

  it('clears the time error and saves the typed time once a repeat fills the empty date', () => {
    const { actor, effects } = startDueDialog();

    actor.send({
      type: 'opened',
      due: { date: '', time: '', isOptional: false },
      repeat: null,
      today: '2026-12-17',
    });
    actor.send({ type: 'timeChanged', time: '09:30' });
    actor.send({ type: 'setPressed', repeat: null, today: '2026-12-17', firstDayOfWeek: 'monday' });
    const errorBefore = actor.getSnapshot().context.timeError;
    actor.send({ type: 'presetChosen', preset: 'daily' });
    const errorAfter = actor.getSnapshot().context.timeError;
    actor.send({ type: 'setPressed', repeat: null, today: '2026-12-17', firstDayOfWeek: 'monday' });

    expect([errorBefore, errorAfter]).toEqual(['Set the due date first.', null]);
    expect(effects.setDue).toHaveBeenCalledWith(
      { date: '2026-12-17', time: '09:30', isOptional: false },
      {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      }
    );
  });
});
