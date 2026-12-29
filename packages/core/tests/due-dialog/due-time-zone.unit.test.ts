import { describe, expect, it } from 'vitest';

import {
  isLastTimeChosen,
  toDueHereText,
  toDueTimeZoneOptions,
  toDueTimeZoneText,
} from '../../src/due-dialog/due-dialog';
import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';
import { toZoneMoment } from '../_fixtures/task/zone-moment';

const daily = {
  type: 'dueDates' as const,
  ifMissed: 'oweAll' as const,
  rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
};

describe('the time zone in the due date dialog', () => {
  it('sets the time zone chosen for a due time, and leaves the date and time as they are', () => {
    const { actor, effects } = startDueDialog();
    const due = { date: '2026-12-22', time: '09:00', isOptional: false };

    actor.send({ type: 'opened', due, repeat: null, today: '2026-12-21' });
    actor.send({ type: 'timeZoneChosen', timeZone: 'Asia/Tokyo' });
    actor.send({ type: 'setPressed', repeat: null });

    expect(effects.setDue).toHaveBeenCalledWith({ ...due, timeZone: 'Asia/Tokyo' }, null);
  });

  it('sets no time zone after "Wherever I am" is chosen', () => {
    const { actor, effects } = startDueDialog();
    const due = { date: '2026-12-22', time: '09:00', isOptional: false };
    const opened = { ...due, timeZone: 'America/New_York' };

    actor.send({ type: 'opened', due: opened, repeat: null, today: '2026-12-21' });
    actor.send({ type: 'timeZoneChosen', timeZone: null });
    actor.send({ type: 'setPressed', repeat: null });

    expect(effects.setDue).toHaveBeenCalledWith(due, null);
  });

  it('keeps the time zone while another time is typed, and removes it with an empty time', () => {
    const due = {
      date: '2026-12-22',
      time: '09:00',
      timeZone: 'America/New_York',
      isOptional: false,
    };
    const retyped = startDueDialog();
    const emptied = startDueDialog();

    retyped.actor.send({ type: 'opened', due, repeat: null, today: '2026-12-21' });
    retyped.actor.send({ type: 'timeChanged', time: '' });
    retyped.actor.send({ type: 'timeChanged', time: '10:00' });
    retyped.actor.send({ type: 'setPressed', repeat: null });
    emptied.actor.send({ type: 'opened', due, repeat: null, today: '2026-12-21' });
    emptied.actor.send({ type: 'timeChanged', time: '' });
    emptied.actor.send({ type: 'setPressed', repeat: null });

    expect(retyped.effects.setDue).toHaveBeenCalledWith({ ...due, time: '10:00' }, null);
    expect(emptied.effects.setDue).toHaveBeenCalledWith(
      { date: '2026-12-22', time: '', isOptional: false },
      null
    );
  });

  it('goes back to "Wherever I am" when the date is cleared', () => {
    const { actor } = startDueDialog();
    const due = { date: '2026-12-22', time: '09:00', timeZone: 'Asia/Tokyo', isOptional: false };

    actor.send({ type: 'opened', due, repeat: null, today: '2026-12-21' });
    actor.send({ type: 'dateCleared' });

    expect(toDueTimeZoneText(actor.getSnapshot().context.timeZone)).toBe('Wherever I am');
  });

  it('forgets a chosen time zone when the dialog closes without saving', () => {
    const { actor, effects } = startDueDialog();
    const due = { date: '2026-12-22', time: '09:00', isOptional: false };

    actor.send({ type: 'opened', due, repeat: null, today: '2026-12-21' });
    actor.send({ type: 'timeZoneChosen', timeZone: 'Asia/Tokyo' });
    actor.send({ type: 'dismissed' });
    actor.send({ type: 'opened', due, repeat: null, today: '2026-12-21' });

    expect(effects.setDue).not.toHaveBeenCalled();
    expect(actor.getSnapshot().context.timeZone).toBeNull();
  });

  it('finds the last time of a task that ends on its due date in Tokyo', () => {
    const { actor } = startDueDialog();
    const due = { date: '2026-12-23', time: '01:00', timeZone: 'Asia/Tokyo', isOptional: false };
    const moment = toZoneMoment('America/New_York', '2026-12-22T14:00:00.000Z');
    const endsToday = { ...daily, ends: { type: 'onDate' as const, date: '2026-12-23' } };

    actor.send({ type: 'opened', due, repeat: endsToday, today: '2026-12-22' });

    expect(isLastTimeChosen(actor.getSnapshot().context, { moment })).toBe(true);
  });
});

describe('the time where you are', () => {
  it('names the time in London, and the day too when it is another date there', () => {
    const inLondon = toZoneMoment('Europe/London', '2026-12-21T12:00:00.000Z');
    const input = {
      openedDate: '2026-12-22',
      draft: '2026-12-22',
      timeDraft: '09:00',
      timeZone: 'America/New_York',
      isOptional: false,
    };

    expect(toDueHereText(input, inLondon)).toBe('14:00 in London');
    expect(toDueHereText({ ...input, timeDraft: '23:30' }, inLondon)).toBe('Wed 04:30 in London');
  });

  it('names nothing in the same time zone, for "Wherever I am", and for a time that is not valid', () => {
    const inNewYork = toZoneMoment('America/New_York', '2026-12-21T12:00:00.000Z');
    const inLondon = toZoneMoment('Europe/London', '2026-12-21T12:00:00.000Z');
    const input = {
      openedDate: '2026-12-22',
      draft: '2026-12-22',
      timeDraft: '09:00',
      timeZone: 'America/New_York',
      isOptional: false,
    };

    expect(toDueHereText(input, inNewYork)).toBe('');
    expect(toDueHereText({ ...input, timeZone: null }, inLondon)).toBe('');
    expect(toDueHereText({ ...input, timeDraft: '9 o' }, inLondon)).toBe('');
  });
});

describe('the time zones to choose from', () => {
  it('starts with "Wherever I am" and your time zone, and lists every other time zone once', () => {
    const options = toDueTimeZoneOptions(toZoneMoment('Europe/London', '2026-12-21T12:00:00.000Z'));
    const timeZones = options.map(({ timeZone }) => timeZone);

    expect(options.slice(0, 2).map(({ label }) => label)).toEqual([
      'Wherever I am',
      '(GMT+0) United Kingdom Time - London',
    ]);
    expect(timeZones).toContain('Asia/Tokyo');
    expect(new Set(timeZones).size).toBe(timeZones.length);
  });

  it('lists every time zone after "Wherever I am" when your time zone is outside the list', () => {
    const options = toDueTimeZoneOptions(toZoneMoment('-11:00', '2026-12-21T12:00:00.000Z'));

    expect(options.slice(0, 2).map(({ label }) => label)).toEqual([
      'Wherever I am',
      '(GMT-11) American Samoa Time - Midway',
    ]);
    expect(options.map(({ timeZone }) => timeZone)).toContain('Europe/London');
  });

  it('names a time zone by the city that its choice in the list shows', () => {
    expect(toDueTimeZoneText('Asia/Kolkata')).toBe('Mumbai');
    expect(toDueTimeZoneText('America/Edmonton')).toBe('Calgary');
  });

  it('names a time zone by its place, and a time zone outside the list by its distance to GMT', () => {
    expect(toDueTimeZoneText('America/New_York')).toBe('New York');
    expect(toDueTimeZoneText('America/Argentina/Buenos_Aires')).toBe('Buenos Aires');
    expect(toDueTimeZoneText('UTC')).toBe('UTC');
    expect(toDueTimeZoneText('-11:00')).toBe('GMT-11:00');
  });
});
