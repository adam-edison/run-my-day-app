import request from 'supertest';
import { describe, expect, it } from 'vitest';

import {
  FAKE_GOOGLE_CLIENT_ID,
  FAKE_GOOGLE_CLIENT_SECRET,
} from '../_fakes/google/google-service.fake';
import {
  connectCalendar,
  createCalendarApp,
  signUpCalendarUser,
  startGoogleServiceFake,
} from '../_fixtures/calendar/calendar-app';

describe('Blocks calendar choice with PostgreSQL and a fake Google service', () => {
  it('lists every calendar whose events it can read, on every page, the main calendar first and the rest by name', async () => {
    const google = await startGoogleServiceFake();
    google.calendarList.pageSize = 2;
    google.calendarList.calendars = [
      { id: 'workouts-id', summary: 'Workouts' },
      { id: 'room-10-id', summary: 'Room 10' },
      { id: 'room-9-id', summary: 'Room 9' },
      { id: 'errands-id', summary: 'Shared errands', summaryOverride: 'Errands' },
      { id: 'ada@example.com', summary: 'ada@example.com', primary: true },
      { id: 'holidays-id', summary: 'Holidays', hidden: true },
      { id: 'colleague-id', summary: 'Colleague', accessRole: 'freeBusyReader' },
    ];
    const app = createCalendarApp(google);
    const { agent } = await signUpCalendarUser(app, '192.0.2.11');

    await connectCalendar(agent);
    const status = await agent.get('/api/settings/calendar');

    expect(status.body).toEqual({
      state: 'connected',
      daysAhead: 14,
      calendars: [
        { id: 'ada@example.com', name: 'ada@example.com' },
        { id: 'errands-id', name: 'Errands' },
        { id: 'holidays-id', name: 'Holidays' },
        { id: 'room-9-id', name: 'Room 9' },
        { id: 'room-10-id', name: 'Room 10' },
        { id: 'workouts-id', name: 'Workouts' },
      ],
      blocksCalendars: [],
    });
  });

  it('saves the chosen blocks calendar and reads it back', async () => {
    const google = await startGoogleServiceFake();
    google.calendarList.calendars = [
      { id: 'ada@example.com', summary: 'ada@example.com', primary: true },
      { id: 'workouts-id', summary: 'Workouts' },
    ];
    const app = createCalendarApp(google);
    const { agent } = await signUpCalendarUser(app, '192.0.2.12');

    await connectCalendar(agent);
    const choice = await agent
      .put('/api/settings/calendar/blocks-calendars')
      .send({ calendarIds: ['workouts-id'] });
    const status = await agent.get('/api/settings/calendar');

    expect(choice.status).toBe(200);
    expect(status.body).toEqual({
      state: 'connected',
      daysAhead: 14,
      calendars: [
        { id: 'ada@example.com', name: 'ada@example.com' },
        { id: 'workouts-id', name: 'Workouts' },
      ],
      blocksCalendars: [{ id: 'workouts-id', name: 'Workouts', lastReadAt: expect.any(String) }],
    });
  });

  it('refuses a calendar that is not in the Google calendar list and keeps the earlier choice', async () => {
    const google = await startGoogleServiceFake();
    google.calendarList.calendars = [
      { id: 'ada@example.com', summary: 'ada@example.com', primary: true },
      { id: 'workouts-id', summary: 'Workouts' },
    ];
    const app = createCalendarApp(google);
    const { agent } = await signUpCalendarUser(app, '192.0.2.13');

    await connectCalendar(agent);
    await agent
      .put('/api/settings/calendar/blocks-calendars')
      .send({ calendarIds: ['workouts-id'] });
    const refused = await agent
      .put('/api/settings/calendar/blocks-calendars')
      .send({ calendarIds: ['someone-elses-calendar'] });
    const status = await agent.get('/api/settings/calendar');

    expect(refused.status).toBe(404);
    expect(status.body).toMatchObject({
      blocksCalendars: [{ id: 'workouts-id', name: 'Workouts' }],
    });
  });

  it('keeps a blocks calendar removed at Google, so Settings can ask for another', async () => {
    const google = await startGoogleServiceFake();
    google.calendarList.calendars = [
      { id: 'ada@example.com', summary: 'ada@example.com', primary: true },
      { id: 'workouts-id', summary: 'Workouts' },
    ];
    const app = createCalendarApp(google);
    const { agent } = await signUpCalendarUser(app, '192.0.2.14');

    await connectCalendar(agent);
    await agent
      .put('/api/settings/calendar/blocks-calendars')
      .send({ calendarIds: ['workouts-id'] });
    google.calendarList.calendars = [
      { id: 'ada@example.com', summary: 'ada@example.com', primary: true },
    ];
    const status = await agent.get('/api/settings/calendar');

    expect(status.body).toEqual({
      state: 'connected',
      daysAhead: 14,
      calendars: [{ id: 'ada@example.com', name: 'ada@example.com' }],
      blocksCalendars: [{ id: 'workouts-id', name: 'Workouts', lastReadAt: expect.any(String) }],
    });
  });

  it('asks to connect again when Google rejects the stored refresh token, and keeps the choice after connecting again', async () => {
    const google = await startGoogleServiceFake();
    google.calendarList.calendars = [
      { id: 'ada@example.com', summary: 'ada@example.com', primary: true },
      { id: 'workouts-id', summary: 'Workouts' },
    ];
    const app = createCalendarApp(google);
    const { agent } = await signUpCalendarUser(app, '192.0.2.15');

    await connectCalendar(agent);
    await agent
      .put('/api/settings/calendar/blocks-calendars')
      .send({ calendarIds: ['workouts-id'] });
    google.rejectIssuedRefreshTokens();
    const rejected = await agent.get('/api/settings/calendar');
    const choiceWhileRejected = await agent
      .put('/api/settings/calendar/blocks-calendars')
      .send({ calendarIds: ['ada@example.com'] });
    await connectCalendar(agent);
    const reconnected = await agent.get('/api/settings/calendar');

    expect(rejected.body).toEqual({ state: 'reconnectNeeded', daysAhead: 14 });
    expect(choiceWhileRejected.body).toEqual({ state: 'reconnectNeeded', daysAhead: 14 });
    expect(reconnected.body).toMatchObject({
      state: 'connected',
      daysAhead: 14,
      blocksCalendars: [{ id: 'workouts-id', name: 'Workouts' }],
    });
  });

  it('reports the calendar list as unavailable when Google does not send it', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const { agent } = await signUpCalendarUser(app, '192.0.2.16');

    await connectCalendar(agent);
    google.calendarList.fails = true;
    const status = await agent.get('/api/settings/calendar');
    const choice = await agent
      .put('/api/settings/calendar/blocks-calendars')
      .send({ calendarIds: ['ada@example.com'] });

    expect(status.body).toEqual({ state: 'calendarsUnavailable', daysAhead: 14 });
    expect(choice.body).toEqual({ state: 'calendarsUnavailable', daysAhead: 14 });
  });

  it('deletes the blocks calendar choice on disconnect', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const { agent } = await signUpCalendarUser(app, '192.0.2.17');

    await connectCalendar(agent);
    await agent
      .put('/api/settings/calendar/blocks-calendars')
      .send({ calendarIds: ['ada@example.com'] });
    await agent.delete('/api/settings/calendar/connection');
    await connectCalendar(agent);
    const status = await agent.get('/api/settings/calendar');

    expect(status.body).toMatchObject({
      state: 'connected',
      daysAhead: 14,
      blocksCalendars: [],
    });
  });

  it('asks to connect again when the stored token was encrypted with another key', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const { agent, cookie } = await signUpCalendarUser(app, '192.0.2.20');
    const appWithNewKey = createCalendarApp(google, {
      googleSettings: {
        GOOGLE_CLIENT_ID: FAKE_GOOGLE_CLIENT_ID,
        GOOGLE_CLIENT_SECRET: FAKE_GOOGLE_CLIENT_SECRET,
        CALENDAR_TOKEN_ENCRYPTION_KEY: Buffer.alloc(32, 9).toString('base64'),
      },
    });

    await connectCalendar(agent);
    const status = await request(appWithNewKey)
      .get('/api/settings/calendar')
      .set({ 'X-CSRF-Token': 'orpc', Cookie: cookie });

    expect(status.body).toEqual({ state: 'reconnectNeeded', daysAhead: 14 });
  });
});
