import { describe, expect, it } from 'vitest';

import { readDayPage, readDayRows, readHomeDay, timed } from '../_fixtures/day-timeline/utc-day';

describe('the days of the whole day', () => {
  it.each([
    [-1, 'Yesterday, Dec 22', 'Nothing is planned on this day.'],
    [0, 'Today, Dec 23', 'Nothing is planned today.'],
    [1, 'Tomorrow, Dec 24', 'Nothing is planned on this day.'],
    [2, 'Friday, Dec 25', 'Nothing is planned on this day.'],
  ])('names the day %i days from today "%s"', (daysFromToday, title, emptyText) => {
    const page = readDayPage({ now: '2026-12-23T12:00', events: [] }, daysFromToday);

    expect([page.title, page.emptyText]).toEqual([title, emptyText]);
  });

  it('waits for the read of Friday when the last read ends on Friday at 8:00', () => {
    const wednesday = {
      now: '2026-12-23T08:00',
      lastReadAt: '2026-12-23T08:00:00.000Z',
      events: [timed('Morning', '2026-12-25T07:00', '2026-12-25T07:30')],
    };
    const dentist = timed('Dentist', '2026-12-25T14:00', '2026-12-25T14:45');
    const dayRead = {
      date: '2026-12-25',
      events: [...wednesday.events, dentist],
      hasFailed: false,
    };

    expect(readDayPage(wednesday, 2).readState).toBe('loading');
    expect(readDayPage({ ...wednesday, dayRead }, 2).readState).toBe('ready');
    expect(readDayRows({ ...wednesday, dayRead }, 2)).toEqual([
      '7:00 | Morning | 30 min',
      '14:00 | Dentist | 45 min',
    ]);
  });

  it('shows the saved events of a covered day until its read answers, and after its read fails', () => {
    const day = {
      now: '2026-12-23T08:00',
      lastReadAt: '2026-12-23T08:00:00.000Z',
      events: [timed('Work', '2026-12-24T09:00', '2026-12-24T17:00')],
    };
    const failedRead = { date: '2026-12-24', events: null, hasFailed: true };

    expect(readDayPage(day, 1).readState).toBe('ready');
    expect(readDayRows(day, 1)).toEqual(['9:00 | Work | 8 h']);
    expect(readDayPage({ ...day, dayRead: failedRead }, 1).readState).toBe('ready');
    expect(readDayRows({ ...day, dayRead: failedRead }, 1)).toEqual(['9:00 | Work | 8 h']);
  });

  it('says that a day outside the last read failed, and ignores the read of another day', () => {
    const day = { now: '2026-12-23T08:00', lastReadAt: '2026-12-23T08:00:00.000Z', events: [] };
    const failedRead = { date: '2027-01-22', events: null, hasFailed: true };

    expect(readDayPage({ ...day, dayRead: failedRead }, 30).readState).toBe('failed');
    expect(readDayPage({ ...day, dayRead: failedRead }, 31).readState).toBe('loading');
  });

  it('does not call today empty when the last read is five days old', () => {
    const day = { now: '2026-12-23T08:00', lastReadAt: '2026-12-18T08:00:00.000Z', events: [] };
    const failedRead = { date: '2026-12-23', events: null, hasFailed: true };
    const goodRead = { date: '2026-12-23', events: [], hasFailed: false };

    expect(readDayPage(day).readState).toBe('loading');
    expect(readDayPage({ ...day, dayRead: failedRead }).readState).toBe('failed');
    expect(readDayPage({ ...day, dayRead: goodRead }).readState).toBe('ready');
    expect(readHomeDay({ ...day, dayRead: failedRead }).readState).toBe('failed');
  });

  it('keeps the saved events of today when today is only partly read', () => {
    const day = {
      now: '2026-12-25T07:10',
      lastReadAt: '2026-12-23T08:00:00.000Z',
      events: [timed('Morning', '2026-12-25T07:00', '2026-12-25T07:30')],
      dayRead: { date: '2026-12-25', events: null, hasFailed: true },
    };

    expect(readDayPage(day).readState).toBe('ready');
    expect(readDayRows(day)).toEqual(['7:00 | Morning | 30 min | now']);
    expect(readHomeDay(day).now.title).toBe('Morning');
  });
});
