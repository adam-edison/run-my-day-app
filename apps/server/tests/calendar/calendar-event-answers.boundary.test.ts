import { describe, expect, it } from 'vitest';

import {
  connectCalendar,
  createCalendarApp,
  signUpCalendarUser,
  startGoogleServiceFake,
} from '../_fixtures/calendar/calendar-app';

describe('Calendar event answers with PostgreSQL and a fake Google service', () => {
  it('removes the earlier calendar events when the first read of a new choice fails', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, {
      clockClient: { now: () => new Date('2026-12-18T10:42:00Z') },
    });
    const { agent } = await signUpCalendarUser(app, '203.0.113.55');
    google.calendarList.calendars = [
      { id: 'blocks-id', summary: 'Blocks', primary: true },
      { id: 'other-id', summary: 'Other' },
    ];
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

    google.calendarEvents.fails = true;
    const choice = await agent
      .put('/api/settings/calendar/blocks-calendars')
      .send({ calendarIds: ['other-id'] });
    const read = await agent.post('/api/calendar/events/reads').send({});

    expect(choice.body.blocksCalendars).toEqual([
      { id: 'other-id', name: 'Other', lastReadAt: null },
    ]);
    expect(read.body).toEqual({
      events: [],
      lastReadAt: null,
      blocksCalendarReads: [{ id: 'other-id', lastReadAt: null }],
      daysAhead: 14,
    });
  });

  it('keeps the events when the same calendar is chosen again and its read fails', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, {
      clockClient: { now: () => new Date('2026-12-18T10:42:00Z') },
    });
    const { agent } = await signUpCalendarUser(app, '203.0.113.56');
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

    google.calendarEvents.fails = true;
    const choice = await agent
      .put('/api/settings/calendar/blocks-calendars')
      .send({ calendarIds: ['blocks-id'] });
    const read = await agent.post('/api/calendar/events/reads').send({});

    expect(choice.body.blocksCalendars[0].lastReadAt).toBe('2026-12-18T10:42:00.000Z');
    expect(read.body.events).toHaveLength(1);
  });

  it('keeps the last copy of an event that Google sends on two pages', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, {
      clockClient: { now: () => new Date('2026-12-18T10:42:00Z') },
    });
    const { agent } = await signUpCalendarUser(app, '203.0.113.57');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    google.calendarEvents.pageSize = 1;
    google.calendarEvents.calendars = [
      {
        calendarId: 'blocks-id',
        events: [
          {
            id: 'evt-1',
            summary: 'Before',
            start: { dateTime: '2026-12-19T07:00:00Z' },
            end: { dateTime: '2026-12-19T08:00:00Z' },
          },
          {
            id: 'evt-1',
            summary: 'After',
            start: { dateTime: '2026-12-19T09:00:00Z' },
            end: { dateTime: '2026-12-19T10:00:00Z' },
          },
        ],
      },
    ];

    await connectCalendar(agent);
    await agent.put('/api/settings/calendar/blocks-calendars').send({ calendarIds: ['blocks-id'] });
    const read = await agent.post('/api/calendar/events/reads').send({});

    expect(read.body.events).toEqual([
      {
        kind: 'timed',
        googleEventId: 'evt-1',
        title: 'After',
        startsAt: '2026-12-19T09:00:00.000Z',
        endsAt: '2026-12-19T10:00:00.000Z',
      },
    ]);
  });
});
