import { describe, expect, it } from 'vitest';

import { toDayPage } from '../../src/day-timeline/day-timeline';
import { readDayPage, readDayRows, timed } from '../_fixtures/day-timeline/utc-day';

describe('the rows of the whole day', () => {
  it('lists the events in time order with their lengths, and the current free time', () => {
    const rows = readDayRows({
      now: '2026-12-23T08:48',
      events: [
        timed('Housework', '2026-12-23T10:00', '2026-12-23T11:30'),
        timed('Morning', '2026-12-23T06:30', '2026-12-23T08:40'),
        timed('Dentist', '2026-12-23T12:00', '2026-12-23T12:45'),
      ],
    });

    expect(rows).toEqual([
      '6:30 | Morning | done',
      '8:40 | Free time | 1 h 20 min | now',
      '10:00 | Housework | 1 h 30 min',
      '12:00 | Dentist | 45 min',
    ]);
  });

  it('shows each stretch of free time of the free-time example while it lasts', () => {
    const events = [
      timed('Morning', '2026-12-23T07:00', '2026-12-23T07:18'),
      timed('Work', '2026-12-23T08:00', '2026-12-23T09:00'),
      timed('Dentist', '2026-12-23T09:00', '2026-12-23T09:30'),
    ];

    expect(readDayRows({ now: '2026-12-23T07:18', events })).toEqual([
      '7:00 | Morning | done',
      '7:18 | Free time | 42 min | now',
      '8:00 | Work | 1 h',
      '9:00 | Dentist | 30 min',
    ]);
    expect(readDayRows({ now: '2026-12-23T09:00', events })).toEqual([
      '7:00 | Morning | done',
      '8:00 | Work | done',
      '9:00 | Dentist | 30 min | now',
    ]);
    expect(readDayRows({ now: '2026-12-23T10:00', events })).toEqual([
      '7:00 | Morning | done',
      '8:00 | Work | done',
      '9:00 | Dentist | done',
      '9:30 | Free time | rest of the day | now',
    ]);
  });

  it('starts free time at the start of the day when no event came before it', () => {
    const rows = readDayRows({
      now: '2026-12-23T06:00',
      events: [timed('Morning', '2026-12-23T07:00', '2026-12-23T08:00')],
    });

    expect(rows).toEqual(['4:00 | Free time | 3 h | now', '7:00 | Morning | 1 h']);
  });

  it('starts free time when an event of the day before ends', () => {
    const rows = readDayRows({
      now: '2026-12-23T07:30',
      events: [
        timed('Sleep', '2026-12-22T23:00', '2026-12-23T07:00'),
        timed('Work', '2026-12-23T08:00', '2026-12-23T09:00'),
      ],
    });

    expect(rows).toEqual(['7:00 | Free time | 1 h | now', '8:00 | Work | 1 h']);
  });

  it('highlights the later of two events that overlap, as in the Morning and Workout example', () => {
    const events = [
      timed('Morning', '2026-12-23T07:00', '2026-12-23T08:00'),
      timed('Workout', '2026-12-23T07:30', '2026-12-23T08:30'),
    ];

    expect(readDayRows({ now: '2026-12-23T07:40', events })).toEqual([
      '7:00 | Morning | 1 h',
      '7:30 | Workout | 1 h | now',
    ]);
  });

  it('shows no free time during a run', () => {
    const rows = readDayRows({
      now: '2026-12-23T08:48',
      isRunGoing: true,
      events: [timed('Housework', '2026-12-23T10:00', '2026-12-23T11:30')],
    });

    expect(rows).toEqual(['10:00 | Housework | 1 h 30 min']);
  });

  it('leaves out an all-day event', () => {
    const { rows } = readDayPage({
      now: '2026-12-23T08:00',
      events: [
        {
          kind: 'allDay',
          googleEventId: 'holiday',
          title: 'Holiday',
          startDate: '2026-12-23',
          endDate: '2026-12-24',
        },
      ],
    });

    expect(rows).toEqual([]);
  });

  it('gives two events with the same title their own rows', () => {
    const { rows } = readDayPage({
      now: '2026-12-23T06:00',
      events: [
        timed('Walk', '2026-12-23T06:00', '2026-12-23T06:30'),
        timed('Walk', '2026-12-23T18:00', '2026-12-23T18:30'),
      ],
    });

    expect(rows.map(row => `${row.time} ${row.title}`)).toEqual(['6:00 Walk', '18:00 Walk']);
    expect(new Set(rows.map(row => row.id)).size).toBe(2);
  });

  it('names an event with no title', () => {
    const rows = readDayRows({
      now: '2026-12-23T08:00',
      events: [timed(' ', '2026-12-23T08:00', '2026-12-23T08:30')],
    });

    expect(rows).toEqual(['8:00 | No title | 30 min | now']);
  });

  it('shows an event at 1:00 on the day before when the day starts at 4:00', () => {
    const day = {
      now: '2026-12-23T12:00',
      events: [timed('Late film', '2026-12-24T01:00', '2026-12-24T02:00')],
    };

    expect(readDayRows(day)).toEqual(['4:00 | Free time | 21 h | now', '1:00 | Late film | 1 h']);
    expect(readDayRows(day, 1)).toEqual([]);
  });

  it('shows every event of yesterday as done, with no row on now', () => {
    const rows = readDayRows(
      {
        now: '2026-12-23T12:00',
        events: [
          timed('Morning', '2026-12-22T07:00', '2026-12-22T08:00'),
          timed('Work', '2026-12-22T09:00', '2026-12-22T17:00'),
        ],
      },
      -1
    );

    expect(rows).toEqual(['7:00 | Morning | done', '9:00 | Work | done']);
  });

  it('uses the time zone and the day start in your settings', () => {
    const { title, rows } = toDayPage({
      calendarRead: {
        events: [timed('Dinner', '2026-12-24T00:00', '2026-12-24T01:00')],
        lastReadAt: null,
        daysAhead: 2,
      },
      dayAndTimeHistory: [
        {
          effectiveFrom: '2026-12-01T00:00:00.000Z',
          dayStartsAt: '06:00',
          timeZoneMode: 'fixed',
          timeZone: 'America/New_York',
          firstDayOfWeek: 'monday',
        },
      ],
      deviceTimeZone: 'UTC',
      now: '2026-12-23T12:00:00.000Z',
      isRunGoing: false,
      daysFromToday: 0,
    });

    expect(title).toBe('Today, Dec 23');
    expect(rows.map(({ time, title: name, detail }) => [time, name, detail])).toEqual([
      ['6:00', 'Free time', '13 h'],
      ['19:00', 'Dinner', '1 h'],
    ]);
  });
});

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

  it('stops at the first and the last day that the calendar read covers', () => {
    const day = {
      now: '2026-12-23T12:00',
      lastReadAt: '2026-12-23T11:00:00.000Z',
      daysAhead: 3,
      events: [],
    };

    const arrows = [-2, -1, 2, 3].map(daysFromToday => {
      const { hasPreviousDay, hasNextDay } = readDayPage(day, daysFromToday);
      return [daysFromToday, hasPreviousDay, hasNextDay];
    });

    expect(arrows).toEqual([
      [-2, false, true],
      [-1, true, true],
      [2, true, true],
      [3, true, false],
    ]);
  });

  it('goes back from today to the days of a read that is a week old, and not forward', () => {
    const { hasPreviousDay, hasNextDay } = readDayPage({
      now: '2026-12-23T12:00',
      lastReadAt: '2026-12-16T11:00:00.000Z',
      events: [],
    });

    expect([hasPreviousDay, hasNextDay]).toEqual([true, false]);
  });
});
