import { describe, expect, it } from 'vitest';

import { BlocksCalendarRepository } from '../../src/calendar/blocks-calendar.repository';
import {
  connectCalendar,
  createCalendarApp,
  signUpCalendarUser,
  startGoogleServiceFake,
} from '../_fixtures/calendar/calendar-app';
import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';

describe('Blocks calendar choices kept apart between users', () => {
  it('shows each user only their own blocks calendar choice', async () => {
    const google = await startGoogleServiceFake();
    google.calendarList.calendars = [
      { id: 'ada@example.com', summary: 'ada@example.com', primary: true },
      { id: 'workouts-id', summary: 'Workouts' },
    ];
    const app = createCalendarApp(google);
    const alice = await signUpCalendarUser(app, '192.0.2.18');
    const bob = await signUpCalendarUser(app, '192.0.2.19');

    await connectCalendar(alice.agent);
    await connectCalendar(bob.agent);
    await alice.agent
      .put('/api/settings/calendar/blocks-calendars')
      .send({ calendarIds: ['workouts-id'] });
    const bobStatus = await bob.agent.get('/api/settings/calendar');

    expect(bobStatus.body).toMatchObject({
      state: 'connected',
      daysAhead: 14,
      blocksCalendars: [],
    });
  });

  it("finds no blocks calendar when one user's query reads another's choice", async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();
    await database.runAsUser({
      userId: otherUserId,
      run: transaction =>
        new BlocksCalendarRepository({ databaseTransaction: transaction }).replaceBlocksCalendars(
          otherUserId,
          [{ id: 'workouts-id', name: 'Workouts' }]
        ),
    });

    const calendars = await database.runAsUser({
      userId,
      run: transaction =>
        new BlocksCalendarRepository({ databaseTransaction: transaction }).listBlocksCalendars(
          otherUserId
        ),
    });

    expect(calendars).toEqual([]);
  });

  it("keeps a user's blocks calendars when another user's query removes them", async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();
    await database.runAsUser({
      userId: otherUserId,
      run: transaction =>
        new BlocksCalendarRepository({ databaseTransaction: transaction }).replaceBlocksCalendars(
          otherUserId,
          [{ id: 'workouts-id', name: 'Workouts' }]
        ),
    });

    await database.runAsUser({
      userId,
      run: transaction =>
        new BlocksCalendarRepository({ databaseTransaction: transaction }).replaceBlocksCalendars(
          otherUserId,
          []
        ),
    });
    const calendars = await database.runAsUser({
      userId: otherUserId,
      run: transaction =>
        new BlocksCalendarRepository({ databaseTransaction: transaction }).listBlocksCalendars(
          otherUserId
        ),
    });

    expect(calendars).toEqual([{ id: 'workouts-id', name: 'Workouts', lastReadAt: null }]);
  });

  it('refuses a blocks calendar that one user saves for another', async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();

    const saving = database.runAsUser({
      userId,
      run: transaction =>
        new BlocksCalendarRepository({ databaseTransaction: transaction }).replaceBlocksCalendars(
          otherUserId,
          [{ id: 'workouts-id', name: 'Workouts' }]
        ),
    });

    await expect(saving).rejects.toThrow();
  });
});
