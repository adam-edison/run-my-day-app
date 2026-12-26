import { describe, expect, inject, it } from 'vitest';

import { CalendarWatchRepository } from '../../src/calendar/calendar-watch.repository';
import {
  createAppDatabaseClient,
  createOwnerDatabaseClient,
} from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { DatabaseRoleRepository } from '../_repositories/database-role.repository';

describe('Calendar watches kept apart between users', () => {
  it("finds no watch when one user's query reads another's watches", async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();
    await database.runAsUser({
      userId: otherUserId,
      run: transaction =>
        new CalendarWatchRepository({ databaseTransaction: transaction }).saveWatch({
          userId: otherUserId,
          calendarId: 'blocks-id',
          channelId: 'channel-1',
          resourceId: 'resource-1',
          address: 'https://push.example.com/reports',
          expiresAt: new Date('2026-12-25T10:00:00Z'),
        }),
    });

    const watches = await database.runAsUser({
      userId,
      run: transaction =>
        new CalendarWatchRepository({ databaseTransaction: transaction }).listWatches(otherUserId),
    });

    expect(watches).toEqual([]);
  });

  it('rejects a watch saved for another user', async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();

    await expect(
      database.runAsUser({
        userId,
        run: transaction =>
          new CalendarWatchRepository({ databaseTransaction: transaction }).saveWatch({
            userId: otherUserId,
            calendarId: 'blocks-id',
            channelId: 'channel-1',
            resourceId: 'resource-1',
            address: 'https://push.example.com/reports',
            expiresAt: new Date('2026-12-25T10:00:00Z'),
          }),
      })
    ).rejects.toMatchObject({ cause: { code: '42501' } });
  });

  it('grants select, insert, update, and delete on the watches to the app role', async () => {
    const { DATABASE_APP_USER: appRole } = inject('databaseSettings');
    const roles = new DatabaseRoleRepository({ databaseClient: createOwnerDatabaseClient() });

    expect(await roles.findTableGrants(appRole, 'calendar_watch')).toEqual([
      { privilege: 'DELETE' },
      { privilege: 'INSERT' },
      { privilege: 'SELECT' },
      { privilege: 'UPDATE' },
    ]);
  });
});
