import { describe, expect, it } from 'vitest';

import { CalendarConnectionRepository } from '../../src/calendar/calendar-connection.repository';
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
      .put('/api/settings/calendar/blocks-calendar')
      .send({ calendarId: 'workouts-id' });
    const bobStatus = await bob.agent.get('/api/settings/calendar');

    expect(bobStatus.body).toMatchObject({
      state: 'connected',
      daysAhead: 2,
      blocksCalendar: null,
      lastReadAt: null,
    });
  });

  it("finds no blocks calendar when one user's query reads another's choice", async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();
    await database.runAsUser({
      userId: otherUserId,
      run: async transaction => {
        const repository = new CalendarConnectionRepository({ databaseTransaction: transaction });
        await repository.saveConnection({
          userId: otherUserId,
          encryptedRefreshToken: 'v1.iv.tag.ciphertext',
        });
        await repository.saveBlocksCalendar({
          userId: otherUserId,
          blocksCalendar: { id: 'workouts-id', name: 'Workouts' },
        });
      },
    });

    const connections = await database.runAsUser({
      userId,
      run: transaction =>
        new CalendarConnectionRepository({ databaseTransaction: transaction }).findConnections(
          otherUserId
        ),
    });

    expect(connections).toEqual([]);
  });

  it("changes no row when one user saves a blocks calendar on another's connection", async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();
    await database.runAsUser({
      userId: otherUserId,
      run: transaction =>
        new CalendarConnectionRepository({ databaseTransaction: transaction }).saveConnection({
          userId: otherUserId,
          encryptedRefreshToken: 'v1.iv.tag.ciphertext',
        }),
    });

    await database.runAsUser({
      userId,
      run: transaction =>
        new CalendarConnectionRepository({ databaseTransaction: transaction }).saveBlocksCalendar({
          userId: otherUserId,
          blocksCalendar: { id: 'workouts-id', name: 'Workouts' },
        }),
    });
    const [otherConnection] = await database.runAsUser({
      userId: otherUserId,
      run: transaction =>
        new CalendarConnectionRepository({ databaseTransaction: transaction }).findConnections(
          otherUserId
        ),
    });

    expect(otherConnection?.blocksCalendar).toBeNull();
  });
});
