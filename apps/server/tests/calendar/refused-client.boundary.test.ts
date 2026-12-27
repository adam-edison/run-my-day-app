import request from 'supertest';
import { describe, expect, it } from 'vitest';

import {
  FAKE_GOOGLE_CLIENT_ID,
  FAKE_TOKEN_ENCRYPTION_KEY,
} from '../_fakes/google/google-service.fake';
import {
  connectCalendar,
  createCalendarApp,
  signUpCalendarUser,
  startGoogleServiceFake,
} from '../_fixtures/calendar/calendar-app';
import { createOwnerDatabaseClient } from '../_fixtures/database/test-database';
import { TestCalendarConnectionRepository } from '../_repositories/test-calendar-connection.repository';

describe('A Google client that Google refuses, with PostgreSQL and a fake Google service', () => {
  it('reports the refused client when the server restarts with a wrong client secret, and saves no choice', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const { agent, cookie } = await signUpCalendarUser(app, '192.0.2.31');
    const appWithWrongSecret = createCalendarApp(google, {
      googleSettings: {
        GOOGLE_CLIENT_ID: FAKE_GOOGLE_CLIENT_ID,
        GOOGLE_CLIENT_SECRET: 'a-wrong-client-secret',
        CALENDAR_TOKEN_ENCRYPTION_KEY: FAKE_TOKEN_ENCRYPTION_KEY,
      },
    });
    const headers = { 'X-CSRF-Token': 'orpc', Cookie: cookie };

    await connectCalendar(agent);
    const status = await request(appWithWrongSecret).get('/api/settings/calendar').set(headers);
    const choice = await request(appWithWrongSecret)
      .put('/api/settings/calendar/blocks-calendar')
      .set(headers)
      .send({ calendarId: 'ada@example.com' });
    const statusWithRightSecret = await agent.get('/api/settings/calendar');

    expect(status.body).toEqual({ state: 'clientRefused', daysAhead: 2 });
    expect(choice.body).toEqual({ state: 'clientRefused', daysAhead: 2 });
    expect(statusWithRightSecret.body).toMatchObject({
      state: 'connected',
      daysAhead: 2,
      blocksCalendar: null,
      lastReadAt: null,
    });
  });

  it.each(['invalid_client', 'deleted_client'] as const)(
    'reports the refused client when Google answers the refresh with %s',
    async refusedClientError => {
      const google = await startGoogleServiceFake();
      const app = createCalendarApp(google);
      const { agent } = await signUpCalendarUser(app, '192.0.2.32');

      await connectCalendar(agent);
      google.refusedClientError = refusedClientError;
      const status = await agent.get('/api/settings/calendar');

      expect(status.body).toEqual({ state: 'clientRefused', daysAhead: 2 });
    }
  );

  it('asks to connect again when Google says the stored grant belongs to another client', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const { agent } = await signUpCalendarUser(app, '192.0.2.34');

    await connectCalendar(agent);
    google.refusedClientError = 'unauthorized_client';
    const status = await agent.get('/api/settings/calendar');

    expect(status.body).toEqual({ state: 'reconnectNeeded', daysAhead: 2 });
  });

  it('disconnects while Google refuses the client', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const { agent } = await signUpCalendarUser(app, '192.0.2.33');

    await connectCalendar(agent);
    google.refusedClientError = 'deleted_client';
    const disconnect = await agent.delete('/api/settings/calendar/connection');
    const status = await agent.get('/api/settings/calendar');

    expect(disconnect.body).toEqual({ state: 'notConnected' });
    expect(status.body).toEqual({ state: 'notConnected' });
  });

  it.each(['invalid_client', 'deleted_client'] as const)(
    'returns to the Calendar page with the refused client and stores nothing when Google answers the code exchange with %s',
    async refusedClientError => {
      const google = await startGoogleServiceFake();
      const app = createCalendarApp(google);
      const { agent, userId } = await signUpCalendarUser(app, '192.0.2.35');
      const storedRows = new TestCalendarConnectionRepository({
        databaseClient: createOwnerDatabaseClient(),
      });

      google.refusedClientError = refusedClientError;
      const address = await connectCalendar(agent);

      expect(address).toBe('/settings/calendar?calendar=clientRefused');
      expect(await storedRows.findStoredRows(userId)).toEqual([]);
    }
  );

  it('returns to the Calendar page with the refused client when the server has a wrong client secret', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, {
      googleSettings: {
        GOOGLE_CLIENT_ID: FAKE_GOOGLE_CLIENT_ID,
        GOOGLE_CLIENT_SECRET: 'a-wrong-client-secret',
        CALENDAR_TOKEN_ENCRYPTION_KEY: FAKE_TOKEN_ENCRYPTION_KEY,
      },
    });
    const { agent } = await signUpCalendarUser(app, '192.0.2.36');

    const address = await connectCalendar(agent);

    expect(address).toBe('/settings/calendar?calendar=clientRefused');
  });
});
