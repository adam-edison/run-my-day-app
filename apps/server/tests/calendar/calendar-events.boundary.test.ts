import { describe, expect, it } from 'vitest';

import {
  connectCalendar,
  createCalendarApp,
  signUpCalendarUser,
  startGoogleServiceFake,
} from '../_fixtures/calendar/calendar-app';

describe('Calendar event reads with PostgreSQL and a fake Google service', () => {
  it('reads the blocks calendar with the window from 48 hours back to 14 days ahead', async () => {
    const google = await startGoogleServiceFake();
    const clock = { now: () => new Date('2026-12-18T10:42:00Z') };
    const app = createCalendarApp(google, { clockClient: clock });
    const { agent } = await signUpCalendarUser(app, '203.0.113.41');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    google.calendarEvents.calendars = [
      {
        calendarId: 'blocks-id',
        events: [
          {
            id: 'evt-1',
            summary: 'Morning',
            start: { dateTime: '2026-12-19T07:00:00Z' },
            end: { dateTime: '2026-12-19T08:00:00Z' },
          },
        ],
      },
    ];

    await connectCalendar(agent);
    await agent.put('/api/settings/calendar/blocks-calendars').send({ calendarIds: ['blocks-id'] });
    google.calendarEvents.requests.length = 0;
    const read = await agent.post('/api/calendar/events/reads').send({});

    expect(read.status).toBe(200);
    expect(read.body).toEqual({
      lastReadAt: '2026-12-18T10:42:00.000Z',
      blocksCalendarReads: [{ id: 'blocks-id', lastReadAt: '2026-12-18T10:42:00.000Z' }],
      daysAhead: 14,
      events: [
        {
          kind: 'timed',
          googleEventId: 'evt-1',
          title: 'Morning',
          startsAt: '2026-12-19T07:00:00.000Z',
          endsAt: '2026-12-19T08:00:00.000Z',
        },
      ],
    });
    expect(google.calendarEvents.requests[0]).toMatchObject({
      calendarId: 'blocks-id',
      timeMin: '2026-12-16T10:42:00Z',
      timeMax: '2027-01-01T10:42:00Z',
      singleEvents: 'true',
      orderBy: 'startTime',
    });
  });

  it('stores repeating events as the expanded instances Google returns', async () => {
    const google = await startGoogleServiceFake();
    const clock = { now: () => new Date('2026-12-18T10:42:00Z') };
    const app = createCalendarApp(google, { clockClient: clock });
    const { agent } = await signUpCalendarUser(app, '203.0.113.42');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    google.calendarEvents.calendars = [
      {
        calendarId: 'blocks-id',
        events: [
          {
            id: 'workout-18',
            summary: 'Workout',
            start: { dateTime: '2026-12-18T18:00:00Z' },
            end: { dateTime: '2026-12-18T19:00:00Z' },
          },
          {
            id: 'workout-19',
            summary: 'Workout',
            start: { dateTime: '2026-12-19T18:00:00Z' },
            end: { dateTime: '2026-12-19T19:00:00Z' },
          },
        ],
      },
    ];

    await connectCalendar(agent);
    await agent.put('/api/settings/calendar/blocks-calendars').send({ calendarIds: ['blocks-id'] });
    const read = await agent.post('/api/calendar/events/reads').send({});

    expect(read.body.events.map((event: { googleEventId: string }) => event.googleEventId)).toEqual(
      ['workout-18', 'workout-19']
    );
  });

  it('keeps the earlier events and last read time when the read fails', async () => {
    const google = await startGoogleServiceFake();
    let now = new Date('2026-12-18T10:42:00Z');
    const app = createCalendarApp(google, { clockClient: { now: () => now } });
    const { agent } = await signUpCalendarUser(app, '203.0.113.43');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    google.calendarEvents.calendars = [
      {
        calendarId: 'blocks-id',
        events: [
          {
            id: 'evt-1',
            summary: 'Morning',
            start: { dateTime: '2026-12-19T07:00:00Z' },
            end: { dateTime: '2026-12-19T08:00:00Z' },
          },
        ],
      },
    ];

    await connectCalendar(agent);
    await agent.put('/api/settings/calendar/blocks-calendars').send({ calendarIds: ['blocks-id'] });
    await agent.post('/api/calendar/events/reads').send({});
    now = new Date('2026-12-18T11:00:00Z');
    google.calendarEvents.fails = true;
    const read = await agent.post('/api/calendar/events/reads').send({});
    const status = await agent.get('/api/settings/calendar');

    expect(read.body.lastReadAt).toBe('2026-12-18T10:42:00.000Z');
    expect(read.body.events).toHaveLength(1);
    expect(status.body.blocksCalendars[0].lastReadAt).toBe('2026-12-18T10:42:00.000Z');
  });
});
