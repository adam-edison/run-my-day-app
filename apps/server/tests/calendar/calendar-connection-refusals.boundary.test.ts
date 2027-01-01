import { describe, expect, it } from 'vitest';

import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { FAKE_GOOGLE_CLIENT_ID } from '../_fakes/google/google-service.fake';
import {
  answerConsent,
  connectCalendar,
  createCalendarApp,
  finishConnection,
  signUpCalendarUser,
  startConnection,
  startGoogleServiceFake,
} from '../_fixtures/calendar/calendar-app';
import { createOwnerDatabaseClient } from '../_fixtures/database/test-database';
import { TestCalendarConnectionRepository } from '../_repositories/test-calendar-connection.repository';

describe('Google Calendar connections that do not finish', () => {
  it('stores nothing when the user refuses permission at Google', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const { agent, userId } = await signUpCalendarUser(app, '203.0.113.88');
    const storedRows = new TestCalendarConnectionRepository({
      databaseClient: createOwnerDatabaseClient(),
    });
    google.consentAnswer = 'deny';

    const address = await connectCalendar(agent);

    expect(address).toBe('/settings/calendar?calendar=denied');
    expect(await storedRows.findStoredRows(userId)).toEqual([]);
  });

  it('revokes and stores nothing when the user allows only the calendar list', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const { agent, userId } = await signUpCalendarUser(app, '203.0.113.89');
    const storedRows = new TestCalendarConnectionRepository({
      databaseClient: createOwnerDatabaseClient(),
    });
    google.consentAnswer = 'calendarListOnly';

    const address = await connectCalendar(agent);

    expect(address).toBe('/settings/calendar?calendar=permissionMissing');
    expect(google.revokedTokens).toEqual(google.issuedRefreshTokens);
    expect(await storedRows.findStoredRows(userId)).toEqual([]);
  });

  it('keeps the stored connection and revokes nothing when a new connection lacks a permission', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const { agent } = await signUpCalendarUser(app, '203.0.113.99');

    await connectCalendar(agent);
    google.consentAnswer = 'calendarListOnly';
    const address = await connectCalendar(agent);
    const status = await agent.get('/api/settings/calendar');

    expect(address).toBe('/settings/calendar?calendar=permissionMissing');
    expect(google.revokedTokens).toEqual([]);
    expect(status.body).toMatchObject({ state: 'connected', blocksCalendars: [] });
  });

  it('refuses a state value with one changed character', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const { agent, userId } = await signUpCalendarUser(app, '203.0.113.90');
    const storedRows = new TestCalendarConnectionRepository({
      databaseClient: createOwnerDatabaseClient(),
    });

    const authorizationUrl = await startConnection(agent);
    const callbackPath = await answerConsent(authorizationUrl);
    const callback = new URL(callbackPath, 'http://localhost');
    const state = callback.searchParams.get('state') ?? '';
    const changed = state.at(-2) === 'A' ? 'B' : 'A';
    callback.searchParams.set('state', `${state.slice(0, -2)}${changed}${state.slice(-1)}`);
    const address = await finishConnection(agent, `${callback.pathname}${callback.search}`);

    expect(address).toBe('/settings/calendar?calendar=expired');
    expect(await storedRows.findStoredRows(userId)).toEqual([]);
  });

  it('refuses a connection attempt started more than 10 minutes earlier', async () => {
    const google = await startGoogleServiceFake();
    const clockClient = new ClockClientFake(new Date('2026-12-16T09:00:00.000Z'));
    const app = createCalendarApp(google, { clockClient });
    const { agent } = await signUpCalendarUser(app, '203.0.113.91');

    const authorizationUrl = await startConnection(agent);
    const callbackPath = await answerConsent(authorizationUrl);
    clockClient.currentTime = new Date('2026-12-16T09:10:01.000Z');
    const address = await finishConnection(agent, callbackPath);

    expect(address).toBe('/settings/calendar?calendar=expired');
  });

  it('accepts a connection attempt finished just under 10 minutes after it started', async () => {
    const google = await startGoogleServiceFake();
    const clockClient = new ClockClientFake(new Date('2026-12-16T09:00:00.000Z'));
    const app = createCalendarApp(google, { clockClient });
    const { agent } = await signUpCalendarUser(app, '203.0.113.92');

    const authorizationUrl = await startConnection(agent);
    const callbackPath = await answerConsent(authorizationUrl);
    clockClient.currentTime = new Date('2026-12-16T09:09:59.000Z');
    const address = await finishConnection(agent, callbackPath);

    expect(address).toBe('/settings/calendar?calendar=connected');
  });

  it("refuses another user's connection attempt and connects neither user", async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const alice = await signUpCalendarUser(app, '203.0.113.93');
    const bob = await signUpCalendarUser(app, '203.0.113.94');

    const authorizationUrl = await startConnection(alice.agent);
    const callbackPath = await answerConsent(authorizationUrl);
    const address = await finishConnection(bob.agent, callbackPath);
    const aliceStatus = await alice.agent.get('/api/settings/calendar');
    const bobStatus = await bob.agent.get('/api/settings/calendar');

    expect(address).toBe('/settings/calendar?calendar=expired');
    expect([aliceStatus.body, bobStatus.body]).toEqual([
      { state: 'notConnected' },
      { state: 'notConnected' },
    ]);
  });

  it('stores nothing when Google fails the token exchange', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const { agent, userId } = await signUpCalendarUser(app, '203.0.113.95');
    const storedRows = new TestCalendarConnectionRepository({
      databaseClient: createOwnerDatabaseClient(),
    });
    google.failsTokenExchange = true;

    const address = await connectCalendar(agent);

    expect(address).toBe('/settings/calendar?calendar=failed');
    expect(await storedRows.findStoredRows(userId)).toEqual([]);
  });

  it('names the missing settings and refuses to start a connection without them', async () => {
    const google = await startGoogleServiceFake();
    const googleSettings = { GOOGLE_CLIENT_ID: FAKE_GOOGLE_CLIENT_ID };
    const app = createCalendarApp(google, { googleSettings });
    const { agent } = await signUpCalendarUser(app, '203.0.113.97');

    const status = await agent.get('/api/settings/calendar');
    const start = await agent.post('/api/settings/calendar/connection-attempts').send({});

    expect(status.body).toEqual({
      state: 'notConfigured',
      missingSettings: ['GOOGLE_CLIENT_SECRET', 'CALENDAR_TOKEN_ENCRYPTION_KEY'],
    });
    expect(start.status).toBe(412);
  });

  it('reports a failed connection when Google answers a server without the settings', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, { googleSettings: {} });
    const { agent } = await signUpCalendarUser(app, '203.0.113.100');

    const address = await finishConnection(agent, '/api/calendar/google/callback?code=a&state=b');

    expect(address).toBe('/settings/calendar?calendar=failed');
  });

  it('returns to the Calendar page and stores nothing when the session ended before Google answered', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const { agent, userId } = await signUpCalendarUser(app, '203.0.113.98');
    const storedRows = new TestCalendarConnectionRepository({
      databaseClient: createOwnerDatabaseClient(),
    });

    const authorizationUrl = await startConnection(agent);
    const callbackPath = await answerConsent(authorizationUrl);
    await agent.post('/api/auth/sign-out').set('Origin', 'http://localhost:3100').send({});
    const address = await finishConnection(agent, callbackPath);

    expect(address).toBe('/settings/calendar');
    expect(await storedRows.findStoredRows(userId)).toEqual([]);
  });
});
