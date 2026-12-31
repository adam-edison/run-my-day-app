import { describe, expect, it } from 'vitest';

import { readHomeDay, timed } from '../_fixtures/day-timeline/utc-day';

describe('what Home shows', () => {
  it('shows free time with the time left, and the next event', () => {
    const home = readHomeDay({
      now: '2026-12-23T08:48',
      events: [
        timed('Morning', '2026-12-23T06:30', '2026-12-23T08:40'),
        timed('Deep work', '2026-12-23T14:00', '2026-12-23T16:00'),
        timed('Housework', '2026-12-23T10:00', '2026-12-23T11:30'),
      ],
    });

    expect(home).toEqual({
      dateText: 'Wed, Dec 23',
      isEmpty: false,
      readState: 'ready',
      now: { title: 'Free time', detail: '1 h 12 min left' },
      next: { title: 'Housework', time: '10:00', blockId: null },
    });
  });

  it('shows the event that is on with its time left', () => {
    const { now, next } = readHomeDay({
      now: '2026-12-23T07:20',
      events: [
        timed('Morning', '2026-12-23T07:00', '2026-12-23T08:00'),
        timed('Work', '2026-12-23T09:00', '2026-12-23T17:00'),
      ],
    });

    expect(now).toEqual({ title: 'Morning', detail: '40 min left' });
    expect(next).toEqual({ title: 'Work', time: '9:00', blockId: null });
  });

  it('shows the later of two events that overlap, and the first again when the later one ends', () => {
    const events = [
      timed('Work', '2026-12-23T09:00', '2026-12-23T17:00'),
      timed('Dentist', '2026-12-23T11:00', '2026-12-23T11:30'),
    ];

    expect(readHomeDay({ now: '2026-12-23T11:10', events }).now.title).toBe('Dentist');
    expect(readHomeDay({ now: '2026-12-23T11:30', events }).now.title).toBe('Work');
  });

  it('shows free time for the rest of the day after the last event, with nothing next', () => {
    const { now, next } = readHomeDay({
      now: '2026-12-23T18:00',
      events: [
        timed('Work', '2026-12-23T09:00', '2026-12-23T17:00'),
        timed('Morning', '2026-12-24T07:00', '2026-12-24T08:00'),
      ],
    });

    expect(now).toEqual({ title: 'Free time', detail: 'For the rest of the day' });
    expect(next).toBeNull();
  });

  it('shows an event of the day before that is still on', () => {
    const { isEmpty, now } = readHomeDay({
      now: '2026-12-23T05:00',
      events: [timed('Sleep', '2026-12-22T23:00', '2026-12-23T07:00')],
    });

    expect(isEmpty).toBe(false);
    expect(now).toEqual({ title: 'Sleep', detail: '2 h left' });
  });

  it('shows free time after the last event of today ended, also when it began the day before', () => {
    const home = readHomeDay({
      now: '2026-12-23T12:00',
      events: [timed('Sleep', '2026-12-23T02:00', '2026-12-23T11:00')],
    });

    expect(home.isEmpty).toBe(false);
    expect(home.now).toEqual({ title: 'Free time', detail: 'For the rest of the day' });
  });

  it('is empty with no events today, and not during a run', () => {
    const day = {
      now: '2026-12-23T12:00',
      events: [
        timed('Morning', '2026-12-24T07:00', '2026-12-24T08:00'),
        {
          kind: 'allDay' as const,
          googleEventId: 'holiday',
          title: 'Holiday',
          startDate: '2026-12-23',
          endDate: '2026-12-24',
        },
      ],
    };

    expect(readHomeDay(day).isEmpty).toBe(true);
    expect(readHomeDay({ ...day, isRunGoing: true }).isEmpty).toBe(false);
  });
});
