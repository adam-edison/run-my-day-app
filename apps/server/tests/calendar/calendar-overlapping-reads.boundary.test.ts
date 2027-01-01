import { describe, expect, it } from 'vitest';

import {
  connectCalendar,
  createCalendarApp,
  signUpCalendarUser,
  startGoogleServiceFake,
  startEventsRead,
  toEventIds,
} from '../_fixtures/calendar/calendar-app';

describe('Overlapping calendar reads with PostgreSQL and a fake Google service', () => {
  it('answers two reads at the same time with the same events', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, {
      clockClient: { now: () => new Date('2026-12-18T10:42:00Z') },
    });
    const { agent } = await signUpCalendarUser(app, '203.0.113.51');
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

    const held = google.calendarEvents.holdAnswers(2);
    const reads = [startEventsRead(agent), startEventsRead(agent)];
    await held.arrived;
    held.release();
    const [first, second] = await Promise.all(reads);

    expect(first?.status).toBe(200);
    expect(second?.status).toBe(200);
    expect(toEventIds(first)).toEqual(['evt-1']);
    expect(toEventIds(second)).toEqual(['evt-1']);
  });

  it('keeps the events of the calendar chosen while an earlier read waits for Google', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, {
      clockClient: { now: () => new Date('2026-12-18T10:42:00Z') },
    });
    const { agent } = await signUpCalendarUser(app, '203.0.113.52');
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
      {
        calendarId: 'other-id',
        events: [
          {
            id: 'evt-2',
            summary: 'Other',
            start: { dateTime: '2026-12-19T09:00:00Z' },
            end: { dateTime: '2026-12-19T10:00:00Z' },
          },
        ],
      },
    ];
    await connectCalendar(agent);
    await agent.put('/api/settings/calendar/blocks-calendars').send({ calendarIds: ['blocks-id'] });

    const held = google.calendarEvents.holdAnswers(1);
    const earlierRead = startEventsRead(agent);
    await held.arrived;
    await agent.put('/api/settings/calendar/blocks-calendars').send({ calendarIds: ['other-id'] });
    held.release();

    expect(toEventIds(await earlierRead)).toEqual(['evt-2']);
  });

  it('stores nothing when the calendar is disconnected while a read waits for Google', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, {
      clockClient: { now: () => new Date('2026-12-18T10:42:00Z') },
    });
    const { agent } = await signUpCalendarUser(app, '203.0.113.53');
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

    const held = google.calendarEvents.holdAnswers(1);
    const earlierRead = startEventsRead(agent);
    await held.arrived;
    await agent.delete('/api/settings/calendar/connection');
    held.release();

    expect((await earlierRead).body).toEqual({
      events: [],
      lastReadAt: null,
      blocksCalendarReads: [],
      daysAhead: 14,
    });
  });

  it('keeps the newer events when an earlier read gets its answer last', async () => {
    let now = new Date('2026-12-18T10:42:00Z');
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, { clockClient: { now: () => now } });
    const { agent } = await signUpCalendarUser(app, '203.0.113.54');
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

    const held = google.calendarEvents.holdAnswers(1);
    const earlierRead = startEventsRead(agent);
    await held.arrived;
    now = new Date('2026-12-18T10:43:00Z');
    google.calendarEvents.calendars = [
      {
        calendarId: 'blocks-id',
        events: [
          {
            id: 'evt-2',
            summary: 'Evening',
            start: { dateTime: '2026-12-19T18:00:00Z' },
            end: { dateTime: '2026-12-19T19:00:00Z' },
          },
        ],
      },
    ];
    await agent.post('/api/calendar/events/reads').send({});
    held.release();
    const answer = await earlierRead;

    expect(toEventIds(answer)).toEqual(['evt-2']);
    expect(answer.body.lastReadAt).toBe('2026-12-18T10:43:00.000Z');
  });
});
