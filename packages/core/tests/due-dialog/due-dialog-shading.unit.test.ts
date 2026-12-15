import { describe, expect, it } from 'vitest';

import { toShadedDialogDates } from '../../src/due-dialog/due-dialog';
import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('shaded repeat dates in the due date dialog', () => {
  it('shades the next Mondays once Weekly is chosen, before Set date', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '2026-12-14', time: '' },
      repeat: null,
      today: '2026-12-14',
    });
    const beforeChoice = toShadedDialogDates({
      ...actor.getSnapshot().context,
      firstDayOfWeek: 'monday',
    });
    actor.send({ type: 'presetChosen', preset: 'weekly' });
    const afterChoice = toShadedDialogDates({
      ...actor.getSnapshot().context,
      firstDayOfWeek: 'monday',
    });

    expect(beforeChoice).toEqual([]);
    expect(afterChoice).toEqual(['2026-12-21', '2026-12-28', '2027-01-04']);
  });

  it('shades January 14 for a saved monthly repeat after the calendar moves to January', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '2026-12-14', time: '' },
      repeat: {
        type: 'dueDates',
        rule: { frequency: 'monthly', interval: 1, on: { type: 'day', day: 14 } },
        ends: { type: 'never' },
      },
      today: '2026-12-14',
    });
    actor.send({ type: 'monthShifted', change: 1 });

    expect(
      toShadedDialogDates({ ...actor.getSnapshot().context, firstDayOfWeek: 'monday' })
    ).toEqual(['2027-01-14']);
  });

  it('follows a new due date and a repeat count typed before Set date', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '2026-12-14', time: '' },
      repeat: null,
      today: '2026-12-14',
    });
    actor.send({ type: 'presetChosen', preset: 'weekly' });
    actor.send({ type: 'draftChanged', draft: '2026-12-16' });
    actor.send({ type: 'endsChosen', choice: 'afterCount' });
    actor.send({ type: 'endCountChanged', count: '2' });

    expect(
      toShadedDialogDates({ ...actor.getSnapshot().context, firstDayOfWeek: 'monday' })
    ).toEqual(['2026-12-23']);
  });

  it('shades nothing once the repeat is removed', () => {
    const { actor } = startDueDialog();

    actor.send({
      type: 'opened',
      field: 'date',
      due: { date: '2026-12-14', time: '' },
      repeat: {
        type: 'dueDates',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
      today: '2026-12-14',
    });
    actor.send({ type: 'presetChosen', preset: 'none' });

    expect(
      toShadedDialogDates({ ...actor.getSnapshot().context, firstDayOfWeek: 'monday' })
    ).toEqual([]);
  });

  it('shades nothing in the due time dialog', () => {
    const dates = toShadedDialogDates({
      field: 'time',
      draft: '2026-12-14',
      repeat: {
        type: 'dueDates',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
      preset: null,
      ends: null,
      month: '2026-12',
      firstDayOfWeek: 'monday',
    });

    expect(dates).toEqual([]);
  });
});
