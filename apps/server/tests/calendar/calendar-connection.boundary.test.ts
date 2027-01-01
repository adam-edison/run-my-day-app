import { describe, expect, inject, it } from 'vitest';

import { CalendarConnectionRepository } from '../../src/calendar/calendar-connection.repository';
import {
  CALENDAR_LIST_SCOPE,
  EVENTS_SCOPE,
  FAKE_GOOGLE_CLIENT_ID,
} from '../_fakes/google/google-service.fake';
import {
  connectCalendar,
  createCalendarApp,
  signUpCalendarUser,
  startConnection,
  startGoogleServiceFake,
} from '../_fixtures/calendar/calendar-app';
import {
  createAppDatabaseClient,
  createOwnerDatabaseClient,
} from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { DatabaseRoleRepository } from '../_repositories/database-role.repository';
import { TestCalendarConnectionRepository } from '../_repositories/test-calendar-connection.repository';

describe('Google Calendar connection with PostgreSQL and a fake Google service', () => {
  it('asks Google only to read events and the calendar list, with offline access and PKCE', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const { agent } = await signUpCalendarUser(app, '203.0.113.81');

    const authorizationUrl = await startConnection(agent);
    const parameters = new URL(authorizationUrl).searchParams;

    expect({
      clientId: parameters.get('client_id'),
      redirectUri: parameters.get('redirect_uri'),
      scope: parameters.get('scope'),
      accessType: parameters.get('access_type'),
      prompt: parameters.get('prompt'),
      challengeMethod: parameters.get('code_challenge_method'),
    }).toEqual({
      clientId: FAKE_GOOGLE_CLIENT_ID,
      redirectUri: 'http://localhost:3100/api/calendar/google/callback',
      scope: `${EVENTS_SCOPE} ${CALENDAR_LIST_SCOPE}`,
      accessType: 'offline',
      prompt: 'consent',
      challengeMethod: 'S256',
    });
  });

  it('connects, returns to the Calendar page, and reads back as connected', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const { agent } = await signUpCalendarUser(app, '203.0.113.82');

    const address = await connectCalendar(agent);
    const status = await agent.get('/api/settings/calendar');

    expect(address).toBe('/settings/calendar?calendar=connected');
    expect(status.body).toMatchObject({ state: 'connected', blocksCalendars: [] });
  });

  it('stores the refresh token without its plain text', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const { agent, userId } = await signUpCalendarUser(app, '203.0.113.83');
    const storedRows = new TestCalendarConnectionRepository({
      databaseClient: createOwnerDatabaseClient(),
    });

    await connectCalendar(agent);
    const rows = await storedRows.findStoredRows(userId);
    const [refreshToken] = google.issuedRefreshTokens;

    expect(rows).toHaveLength(1);
    expect(refreshToken).toMatch(/^fake-refresh-token-/);
    expect(rows[0]).not.toContain(refreshToken);
  });

  it('shows each user only their own connection', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const alice = await signUpCalendarUser(app, '203.0.113.84');
    const bob = await signUpCalendarUser(app, '203.0.113.85');

    await connectCalendar(alice.agent);
    const bobStatus = await bob.agent.get('/api/settings/calendar');
    await bob.agent.delete('/api/settings/calendar/connection');
    const aliceStatus = await alice.agent.get('/api/settings/calendar');

    expect(bobStatus.body).toEqual({ state: 'notConnected' });
    expect(aliceStatus.body).toMatchObject({ state: 'connected', blocksCalendars: [] });
    expect(google.revokedTokens).toEqual([]);
  });

  it('deletes the connection and revokes the token at Google on disconnect', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const { agent, userId } = await signUpCalendarUser(app, '203.0.113.86');
    const storedRows = new TestCalendarConnectionRepository({
      databaseClient: createOwnerDatabaseClient(),
    });

    await connectCalendar(agent);
    const disconnect = await agent.delete('/api/settings/calendar/connection');

    expect(disconnect.body).toEqual({ state: 'notConnected' });
    expect(google.revokedTokens).toEqual(google.issuedRefreshTokens);
    expect(await storedRows.findStoredRows(userId)).toEqual([]);
  });

  it('deletes the connection on disconnect when Google refuses the revoke', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const { agent, userId } = await signUpCalendarUser(app, '203.0.113.87');
    const storedRows = new TestCalendarConnectionRepository({
      databaseClient: createOwnerDatabaseClient(),
    });

    await connectCalendar(agent);
    google.failsRevoke = true;
    const disconnect = await agent.delete('/api/settings/calendar/connection');

    expect(disconnect.body).toEqual({ state: 'notConnected' });
    expect(await storedRows.findStoredRows(userId)).toEqual([]);
  });

  it('replaces the token and revokes nothing when the user connects again', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const { agent, userId } = await signUpCalendarUser(app, '203.0.113.96');
    const storedRows = new TestCalendarConnectionRepository({
      databaseClient: createOwnerDatabaseClient(),
    });

    await connectCalendar(agent);
    const address = await connectCalendar(agent);
    const [firstToken, secondToken] = google.issuedRefreshTokens;
    const rows = await storedRows.findStoredRows(userId);

    expect(address).toBe('/settings/calendar?calendar=connected');
    expect(google.revokedTokens).toEqual([]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).not.toContain(firstToken);
    expect(rows[0]).not.toContain(secondToken);
  });

  it('rejects a connection saved for another user', async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();

    await expect(
      database.runAsUser({
        userId,
        run: transaction =>
          new CalendarConnectionRepository({ databaseTransaction: transaction }).saveConnection({
            userId: otherUserId,
            encryptedRefreshToken: 'v1.iv.tag.ciphertext',
          }),
      })
    ).rejects.toMatchObject({ cause: { code: '42501' } });
  });

  it("finds no connection when one user's query reads another's connection", async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();
    const saveAsOtherUser = database.runAsUser({
      userId: otherUserId,
      run: transaction =>
        new CalendarConnectionRepository({ databaseTransaction: transaction }).saveConnection({
          userId: otherUserId,
          encryptedRefreshToken: 'v1.iv.tag.ciphertext',
        }),
    });
    await saveAsOtherUser;

    const connections = await database.runAsUser({
      userId,
      run: transaction =>
        new CalendarConnectionRepository({ databaseTransaction: transaction }).findConnections(
          otherUserId
        ),
    });

    expect(connections).toEqual([]);
  });

  it('grants select, insert, update, and delete on the connections to the app role', async () => {
    const { DATABASE_APP_USER: appRole } = inject('databaseSettings');
    const roles = new DatabaseRoleRepository({ databaseClient: createOwnerDatabaseClient() });

    expect(await roles.findTableGrants(appRole, 'google_calendar_connection')).toEqual([
      { privilege: 'DELETE' },
      { privilege: 'INSERT' },
      { privilege: 'SELECT' },
      { privilege: 'UPDATE' },
    ]);
  });
});
