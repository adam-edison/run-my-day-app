import { describe, expect, it } from 'vitest';

import {
  chooseBlocksCalendars,
  connectCalendar,
  createCalendarApp,
  signUpCalendarUser,
  startEventsRead,
  startGoogleServiceFake,
  toEventIds,
} from '../_fixtures/calendar/calendar-app';

describe('Days ahead that the calendar is read, with PostgreSQL and a fake Google service', () => {
  it('starts at 14 days and keeps a saved number', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const { agent } = await signUpCalendarUser(app, '203.0.113.61');
    await connectCalendar(agent);

    const before = await agent.get('/api/settings/calendar');
    const save = await agent.put('/api/settings/calendar/read-ahead').send({ daysAhead: 30 });
    const after = await agent.get('/api/settings/calendar');

    expect(before.body).toMatchObject({ state: 'connected', daysAhead: 14 });
    expect(save.status).toBe(200);
    expect(save.body).toEqual({ daysAhead: 30 });
    expect(after.body).toMatchObject({ state: 'connected', daysAhead: 30 });
  });

  it('replaces the saved number with a newer one', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const { agent } = await signUpCalendarUser(app, '203.0.113.62');
    await connectCalendar(agent);

    await agent.put('/api/settings/calendar/read-ahead').send({ daysAhead: 90 });
    await agent.put('/api/settings/calendar/read-ahead').send({ daysAhead: 2 });
    const status = await agent.get('/api/settings/calendar');

    expect(status.body).toMatchObject({ state: 'connected', daysAhead: 2 });
  });

  it.each([1, 91, 2.5])('refuses %s days and keeps the saved number', async daysAhead => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const { agent } = await signUpCalendarUser(app, '203.0.113.63');
    await connectCalendar(agent);
    await agent.put('/api/settings/calendar/read-ahead').send({ daysAhead: 30 });

    const refused = await agent.put('/api/settings/calendar/read-ahead').send({ daysAhead });
    const status = await agent.get('/api/settings/calendar');

    expect(refused.status).toBe(400);
    expect(status.body).toMatchObject({ state: 'connected', daysAhead: 30 });
  });

  it('uses the saved number from the next read on', async () => {
    const google = await startGoogleServiceFake();
    const clock = { now: () => new Date('2026-12-18T10:42:00Z') };
    const app = createCalendarApp(google, { clockClient: clock });
    const { agent } = await signUpCalendarUser(app, '203.0.113.64');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    google.calendarEvents.calendars = [
      {
        calendarId: 'blocks-id',
        events: [
          {
            id: 'in-20-days',
            summary: 'Workout',
            start: { dateTime: '2027-01-07T07:00:00Z' },
            end: { dateTime: '2027-01-07T08:00:00Z' },
          },
        ],
      },
    ];
    await connectCalendar(agent);
    await chooseBlocksCalendars(agent, ['blocks-id']);
    google.calendarEvents.requests.length = 0;

    await agent.put('/api/settings/calendar/read-ahead').send({ daysAhead: 30 });
    const requestsAfterSaving = google.calendarEvents.requests.length;
    const longRead = await startEventsRead(agent);
    await agent.put('/api/settings/calendar/read-ahead').send({ daysAhead: 2 });
    const shortRead = await startEventsRead(agent);

    expect(requestsAfterSaving).toBe(0);
    expect(google.calendarEvents.requests.map(({ timeMax }) => timeMax)).toEqual([
      '2027-01-17T10:42:00Z',
      '2026-12-20T10:42:00Z',
    ]);
    expect(toEventIds(longRead)).toEqual(['in-20-days']);
    expect(toEventIds(shortRead)).toEqual([]);
    expect([longRead.body.daysAhead, shortRead.body.daysAhead]).toEqual([30, 2]);
  });

  it('uses the saved number for the read of a newly chosen blocks calendar', async () => {
    const google = await startGoogleServiceFake();
    const clock = { now: () => new Date('2026-12-18T10:42:00Z') };
    const app = createCalendarApp(google, { clockClient: clock });
    const { agent } = await signUpCalendarUser(app, '203.0.113.65');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    await connectCalendar(agent);

    await agent.put('/api/settings/calendar/read-ahead').send({ daysAhead: 90 });
    await chooseBlocksCalendars(agent, ['blocks-id']);

    expect(google.calendarEvents.requests.map(({ timeMax }) => timeMax)).toEqual([
      '2027-03-18T10:42:00Z',
    ]);
  });

  it('keeps a separate number for each user', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const alice = await signUpCalendarUser(app, '203.0.113.67');
    const bob = await signUpCalendarUser(app, '203.0.113.68');
    await connectCalendar(alice.agent);
    await connectCalendar(bob.agent);

    await alice.agent.put('/api/settings/calendar/read-ahead').send({ daysAhead: 30 });
    await bob.agent.put('/api/settings/calendar/read-ahead').send({ daysAhead: 90 });
    const aliceStatus = await alice.agent.get('/api/settings/calendar');
    const bobStatus = await bob.agent.get('/api/settings/calendar');

    expect(aliceStatus.body).toMatchObject({ state: 'connected', daysAhead: 30 });
    expect(bobStatus.body).toMatchObject({ state: 'connected', daysAhead: 90 });
  });

  it('keeps the number after disconnecting and connecting again', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const { agent } = await signUpCalendarUser(app, '203.0.113.66');
    await connectCalendar(agent);
    await agent.put('/api/settings/calendar/read-ahead').send({ daysAhead: 30 });

    const disconnected = await agent.delete('/api/settings/calendar/connection').send({});
    await connectCalendar(agent);
    const status = await agent.get('/api/settings/calendar');

    expect(disconnected.body).toEqual({ state: 'notConnected' });
    expect(status.body).toMatchObject({ state: 'connected', daysAhead: 30 });
  });
});
