import request from 'supertest';
import { describe, expect, it } from 'vitest';

import {
  connectCalendar,
  createCalendarApp,
  signUpCalendarUser,
  startGoogleServiceFake,
} from '../_fixtures/calendar/calendar-app';

describe('Calendar event reads with PostgreSQL and a fake Google service, part 2', () => {
  it('keeps earlier events when the stored token is rejected', async () => {
    const google = await startGoogleServiceFake();
    const clock = { now: () => new Date('2026-12-18T10:42:00Z') };
    const app = createCalendarApp(google, { clockClient: clock });
    const { agent } = await signUpCalendarUser(app, '203.0.113.44');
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
    google.rejectIssuedRefreshTokens();
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    const read = await agent.post('/api/calendar/events/reads').send({});

    expect(read.body.lastReadAt).toBe('2026-12-18T10:42:00.000Z');
    expect(read.body.events).toHaveLength(1);
  });

  it('reads at once when another blocks calendar is chosen and disconnect deletes events', async () => {
    const google = await startGoogleServiceFake();
    const clock = { now: () => new Date('2026-12-18T10:42:00Z') };
    const app = createCalendarApp(google, { clockClient: clock });
    const { agent } = await signUpCalendarUser(app, '203.0.113.45');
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
    await agent.put('/api/settings/calendar/blocks-calendars').send({ calendarIds: ['other-id'] });
    const read = await agent.post('/api/calendar/events/reads').send({});
    const ids = read.body.events.map((event: { googleEventId: string }) => event.googleEventId);
    expect(ids).toEqual(['evt-2']);

    await agent.delete('/api/settings/calendar/connection');
    const after = await agent.get('/api/settings/calendar');
    const readAfterDisconnect = await agent.post('/api/calendar/events/reads').send({});
    expect(after.body.state).toBe('notConnected');
    expect(readAfterDisconnect.body).toEqual({
      events: [],
      lastReadAt: null,
      blocksCalendarReads: [],
      daysAhead: 14,
    });
  });

  it('does not read without a signed-in request', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const response = await request(app)
      .post('/api/calendar/events/reads')
      .set({ 'X-CSRF-Token': 'orpc' })
      .send({});

    expect(response.status).toBe(401);
    expect(google.calendarEvents.requests).toEqual([]);
  });

  it('keeps events apart between users', async () => {
    const google = await startGoogleServiceFake();
    const clock = { now: () => new Date('2026-12-18T10:42:00Z') };
    const app = createCalendarApp(google, { clockClient: clock });
    const alice = await signUpCalendarUser(app, '203.0.113.46');
    const bob = await signUpCalendarUser(app, '203.0.113.47');
    google.calendarList.calendars = [
      { id: 'alice-blocks', summary: 'Alice blocks', primary: true },
      { id: 'bob-blocks', summary: 'Bob blocks', primary: true },
    ];
    google.calendarEvents.calendars = [
      {
        calendarId: 'alice-blocks',
        events: [
          {
            id: 'evt-alice',
            summary: 'Alice',
            start: { dateTime: '2026-12-19T07:00:00Z' },
            end: { dateTime: '2026-12-19T08:00:00Z' },
          },
        ],
      },
      {
        calendarId: 'bob-blocks',
        events: [
          {
            id: 'evt-bob',
            summary: 'Bob',
            start: { dateTime: '2026-12-19T09:00:00Z' },
            end: { dateTime: '2026-12-19T10:00:00Z' },
          },
        ],
      },
    ];

    await connectCalendar(alice.agent);
    await alice.agent
      .put('/api/settings/calendar/blocks-calendars')
      .send({ calendarIds: ['alice-blocks'] });
    await connectCalendar(bob.agent);
    await bob.agent
      .put('/api/settings/calendar/blocks-calendars')
      .send({ calendarIds: ['bob-blocks'] });

    google.calendarEvents.fails = true;
    const aliceRead = await alice.agent.post('/api/calendar/events/reads').send({});
    const bobRead = await bob.agent.post('/api/calendar/events/reads').send({});

    const aliceIds = aliceRead.body.events.map(
      (event: { googleEventId: string }) => event.googleEventId
    );
    const bobIds = bobRead.body.events.map(
      (event: { googleEventId: string }) => event.googleEventId
    );
    expect(aliceIds).toEqual(['evt-alice']);
    expect(bobIds).toEqual(['evt-bob']);
  });
});
