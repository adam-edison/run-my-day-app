import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { createOwnerDatabaseClient } from '../_fixtures/database/test-database';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';
import { sendSignOut } from '../_fixtures/authentication/authentication-app';
import { toGoogleCalendarTestConfig } from '../_fixtures/server-config';
import {
  FAKE_GOOGLE_CLIENT_ID,
  FAKE_GOOGLE_CLIENT_SECRET,
  FAKE_TOKEN_ENCRYPTION_KEY,
} from '../_fakes/google/google-service.fake';
import {
  chooseBlocksCalendar,
  connectCalendar,
  createCalendarApp,
  createCalendarContainer,
  signUpCalendarUser,
  startGoogleServiceFake,
} from '../_fixtures/calendar/calendar-app';

describe('Calendar backup check with PostgreSQL and a fake Google service', () => {
  it('reads a live session and skips signed-out and expired sessions', async () => {
    const google = await startGoogleServiceFake();
    const clock = { now: () => new Date('2026-12-18T10:42:00Z') };
    const app = createCalendarApp(google, { clockClient: clock });
    const active = await signUpCalendarUser(app, '203.0.113.31');
    const signedOut = await signUpCalendarUser(app, '203.0.113.32');
    const expired = await signUpCalendarUser(app, '203.0.113.33');

    for (const [user, calendarId] of [
      [active, 'blocks-active'],
      [signedOut, 'blocks-signed-out'],
      [expired, 'blocks-expired'],
    ] as const) {
      google.calendarList.calendars = [{ id: calendarId, summary: 'Blocks', primary: true }];
      google.calendarEvents.calendars = [
        {
          calendarId,
          events: [
            {
              id: `evt-${user.userId}`,
              summary: 'Morning',
              start: { dateTime: '2026-12-19T07:00:00Z' },
              end: { dateTime: '2026-12-19T08:00:00Z' },
            },
          ],
        },
      ];
      await connectCalendar(user.agent);
      await user.agent.put('/api/settings/calendar/blocks-calendar').send({ calendarId });
    }

    const signOut = await sendSignOut({
      app,
      cookie: signedOut.cookie,
      origin: 'http://localhost:3100',
    });
    expect(signOut.status).toBe(200);
    const owner = createOwnerDatabaseClient();
    await owner.database.execute(
      sql`update "session" set expires_at = now() - interval '1 minute' where user_id = ${expired.userId}`
    );
    google.calendarEvents.requests.length = 0;

    const googleCalendar = {
      ...toGoogleCalendarTestConfig({
        GOOGLE_CLIENT_ID: FAKE_GOOGLE_CLIENT_ID,
        GOOGLE_CLIENT_SECRET: FAKE_GOOGLE_CLIENT_SECRET,
        CALENDAR_TOKEN_ENCRYPTION_KEY: FAKE_TOKEN_ENCRYPTION_KEY,
      }),
      endpoints: google.endpoints,
    };
    const container = createDatabaseAppContainer({ googleCalendar });

    await container.cradle.calendarBackupCheckService.checkCalendars();

    expect(google.calendarEvents.requests.map(request => request.calendarId)).toEqual([
      'blocks-active',
    ]);
  });

  it('reads as many days ahead as the user saved', async () => {
    const google = await startGoogleServiceFake();
    const clock = { now: () => new Date('2026-12-18T10:42:00Z') };
    const container = createCalendarContainer(google, { clockClient: clock });
    const app = container.cradle.appRouter.createApp();
    const { agent } = await signUpCalendarUser(app, '203.0.113.34');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    await connectCalendar(agent);
    await chooseBlocksCalendar(agent, 'blocks-id');
    await agent.put('/api/settings/calendar/read-ahead').send({ daysAhead: 30 });
    google.calendarEvents.requests.length = 0;

    await container.cradle.calendarBackupCheckService.checkCalendars();

    expect(google.calendarEvents.requests.map(({ timeMax }) => timeMax)).toEqual([
      '2027-01-17T10:42:00Z',
    ]);
  });

  it('reads nothing when backup check runs and no signed-in user has a blocks calendar', async () => {
    const google = await startGoogleServiceFake();
    const googleCalendar = {
      ...toGoogleCalendarTestConfig({
        GOOGLE_CLIENT_ID: FAKE_GOOGLE_CLIENT_ID,
        GOOGLE_CLIENT_SECRET: FAKE_GOOGLE_CLIENT_SECRET,
        CALENDAR_TOKEN_ENCRYPTION_KEY: FAKE_TOKEN_ENCRYPTION_KEY,
      }),
      endpoints: google.endpoints,
    };
    const container = createDatabaseAppContainer({ googleCalendar });

    await container.cradle.calendarBackupCheckService.checkCalendars();

    expect(google.calendarEvents.requests).toEqual([]);
  });
});
