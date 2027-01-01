import { describe, expect, it } from 'vitest';

import {
  connectCalendar,
  createCalendarApp,
  signUpCalendarUser,
  startGoogleServiceFake,
} from '../_fixtures/calendar/calendar-app';

describe('Calendar event changes with PostgreSQL and a fake Google service', () => {
  it('stores an event without times as an all-day event', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, {
      clockClient: { now: () => new Date('2026-12-18T10:42:00Z') },
    });
    const { agent } = await signUpCalendarUser(app, '203.0.113.58');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    google.calendarEvents.calendars = [
      {
        calendarId: 'blocks-id',
        events: [
          {
            id: 'evt-1',
            summary: 'Holiday',
            start: { date: '2026-12-19' },
            end: { date: '2026-12-20' },
          },
        ],
      },
    ];

    await connectCalendar(agent);
    await agent.put('/api/settings/calendar/blocks-calendars').send({ calendarIds: ['blocks-id'] });
    const read = await agent.post('/api/calendar/events/reads').send({});

    expect(read.body.events).toEqual([
      {
        kind: 'allDay',
        googleEventId: 'evt-1',
        title: 'Holiday',
        startDate: '2026-12-19',
        endDate: '2026-12-20',
      },
    ]);
  });

  it('adds an event created at Google and removes a deleted one with the next read', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, {
      clockClient: { now: () => new Date('2026-12-18T10:42:00Z') },
    });
    const { agent } = await signUpCalendarUser(app, '203.0.113.59');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    google.calendarEvents.calendars = [
      {
        calendarId: 'blocks-id',
        events: [
          {
            id: 'morning',
            summary: 'Morning',
            start: { dateTime: '2026-12-19T07:00:00Z' },
            end: { dateTime: '2026-12-19T08:00:00Z' },
          },
          {
            id: 'noon',
            summary: 'Noon',
            start: { dateTime: '2026-12-19T12:00:00Z' },
            end: { dateTime: '2026-12-19T13:00:00Z' },
          },
        ],
      },
    ];
    await connectCalendar(agent);
    await agent.put('/api/settings/calendar/blocks-calendars').send({ calendarIds: ['blocks-id'] });
    const first = await agent.post('/api/calendar/events/reads').send({});

    google.calendarEvents.calendars = [
      {
        calendarId: 'blocks-id',
        events: [
          {
            id: 'noon',
            summary: 'Noon',
            start: { dateTime: '2026-12-19T12:00:00Z' },
            end: { dateTime: '2026-12-19T13:00:00Z' },
          },
          {
            id: 'evening',
            summary: 'Evening',
            start: { dateTime: '2026-12-19T20:00:00Z' },
            end: { dateTime: '2026-12-19T21:00:00Z' },
          },
        ],
      },
    ];
    const next = await agent.post('/api/calendar/events/reads').send({});

    const firstTitles = first.body.events.map((event: { title: string }) => event.title);
    const nextTitles = next.body.events.map((event: { title: string }) => event.title);
    expect(firstTitles.sort()).toEqual(['Morning', 'Noon']);
    expect(nextTitles.sort()).toEqual(['Evening', 'Noon']);
  });
});
