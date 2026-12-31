import { describe, expect, it } from 'vitest';

import {
  toPickedDateChange,
  toTaskMenuChoices,
} from '../../src/task-menu/task-menu-choices.helpers';

const settings = {
  effectiveFrom: '2026-01-01T00:00:00.000Z',
  dayStartsAt: '04:00',
  timeZoneMode: 'fixed' as const,
  timeZone: 'UTC',
  firstDayOfWeek: 'monday' as const,
};
const daily = {
  type: 'dueDates' as const,
  ifMissed: 'oweAll' as const,
  rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
  ends: { type: 'never' as const },
};

describe('choices for a held task', () => {
  it('offers today, tomorrow, and 7 days from today, and keeps the due time and the optional setting', () => {
    const choices = toTaskMenuChoices(
      {
        status: 'ready',
        due: { date: '2026-12-10', time: '09:00', isOptional: true },
        repeat: null,
      },
      { history: [settings], now: '2026-12-16T12:00:00.000Z' }
    );

    expect(choices).toEqual({
      canChangeDue: true,
      dates: [
        { shortcut: 'today', due: { date: '2026-12-16', time: '09:00', isOptional: true } },
        { shortcut: 'tomorrow', due: { date: '2026-12-17', time: '09:00', isOptional: true } },
        { shortcut: 'nextWeek', due: { date: '2026-12-23', time: '09:00', isOptional: true } },
      ],
      hasNextDate: false,
      canRemoveDate: true,
    });
  });

  it('gives a task without a due date a date with no time, counted from your day before it starts at 04:00', () => {
    const choices = toTaskMenuChoices(
      { status: 'ready', due: null, repeat: null },
      { history: [settings], now: '2026-12-17T01:00:00.000Z' }
    );

    expect(choices.dates[0]?.due).toEqual({ date: '2026-12-16', time: null, isOptional: false });
    expect(choices.canRemoveDate).toBe(false);
  });

  it('leaves out next week and keeps the next date for a daily task that ends tomorrow', () => {
    const choices = toTaskMenuChoices(
      {
        status: 'ready',
        due: { date: '2026-12-16', time: null, isOptional: false },
        repeat: { ...daily, ends: { type: 'onDate', date: '2026-12-17' } },
      },
      { history: [settings], now: '2026-12-16T12:00:00.000Z' }
    );

    expect(choices.dates.map(({ shortcut }) => shortcut)).toEqual(['today', 'tomorrow']);
    expect(choices.hasNextDate).toBe(true);
  });

  it('has no next date on the last date before the end date', () => {
    const choices = toTaskMenuChoices(
      {
        status: 'ready',
        due: { date: '2026-12-17', time: null, isOptional: false },
        repeat: { ...daily, ends: { type: 'onDate', date: '2026-12-17' } },
      },
      { history: [settings], now: '2026-12-16T12:00:00.000Z' }
    );

    expect(choices.hasNextDate).toBe(false);
  });

  it('offers no date change for a Done and a Canceled task', () => {
    const due = { date: '2026-12-16', time: null, isOptional: false };
    const moment = { history: [settings], now: '2026-12-16T12:00:00.000Z' } as const;
    const locked = { canChangeDue: false, dates: [], hasNextDate: false, canRemoveDate: false };

    expect(
      toTaskMenuChoices({ status: 'done', due, repeat: null }, { ...moment, history: [settings] })
    ).toEqual(locked);
    expect(
      toTaskMenuChoices(
        { status: 'canceled', due, repeat: daily },
        { ...moment, history: [settings] }
      )
    ).toEqual(locked);
  });

  it('sends the repeat with a picked date only when the repeat changed', () => {
    const due = { date: '2026-12-20', time: null, isOptional: false };
    const everyOtherDay = { ...daily, rule: { ...daily.rule, interval: 2 } };

    expect(toPickedDateChange({ repeat: daily }, { due, repeat: daily })).toEqual({
      type: 'save',
      fields: { due },
    });
    expect(toPickedDateChange({ repeat: daily }, { due, repeat: everyOtherDay })).toEqual({
      type: 'save',
      fields: { due, repeat: everyOtherDay },
    });
  });

  it('makes "Call Tokyo office" due on your tomorrow in New York, and keeps its time in Tokyo', () => {
    const due = { date: '2026-12-23', time: '01:00', timeZone: 'Asia/Tokyo', isOptional: false };
    const newYork = { ...settings, timeZone: 'America/New_York' };

    const choices = toTaskMenuChoices(
      { status: 'ready', due, repeat: null },
      { history: [newYork], now: '2026-12-22T14:00:00.000Z' }
    );

    expect(choices.dates).toEqual([
      { shortcut: 'today', due },
      { shortcut: 'tomorrow', due: { ...due, date: '2026-12-24' } },
      { shortcut: 'nextWeek', due: { ...due, date: '2026-12-30' } },
    ]);
  });
});
