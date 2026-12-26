import { describe, expect, inject, it } from 'vitest';

import { CalendarSettingsRepository } from '../../src/calendar/calendar-settings.repository';
import {
  createAppDatabaseClient,
  createOwnerDatabaseClient,
} from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { DatabaseRoleRepository } from '../_repositories/database-role.repository';

describe('Calendar settings kept apart between users', () => {
  it("finds the default when one user's query reads another's number", async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();
    await database.runAsUser({
      userId: otherUserId,
      run: transaction =>
        new CalendarSettingsRepository({ databaseTransaction: transaction }).saveDaysAhead(
          otherUserId,
          30
        ),
    });

    const daysAhead = await database.runAsUser({
      userId,
      run: transaction =>
        new CalendarSettingsRepository({ databaseTransaction: transaction }).findDaysAhead(
          otherUserId
        ),
    });

    expect(daysAhead).toBe(2);
  });

  it('rejects a number saved for another user', async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();

    await expect(
      database.runAsUser({
        userId,
        run: transaction =>
          new CalendarSettingsRepository({ databaseTransaction: transaction }).saveDaysAhead(
            otherUserId,
            30
          ),
      })
    ).rejects.toMatchObject({ cause: { code: '42501' } });
  });

  it('rejects a number above 90 in the database', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();

    await expect(
      database.runAsUser({
        userId,
        run: transaction =>
          new CalendarSettingsRepository({ databaseTransaction: transaction }).saveDaysAhead(
            userId,
            91
          ),
      })
    ).rejects.toMatchObject({ cause: { code: '23514' } });
  });

  it('grants select, insert, update, and delete on the settings to the app role', async () => {
    const { DATABASE_APP_USER: appRole } = inject('databaseSettings');
    const roles = new DatabaseRoleRepository({ databaseClient: createOwnerDatabaseClient() });

    expect(await roles.findTableGrants(appRole, 'calendar_settings')).toEqual([
      { privilege: 'DELETE' },
      { privilege: 'INSERT' },
      { privilege: 'SELECT' },
      { privilege: 'UPDATE' },
    ]);
  });
});
