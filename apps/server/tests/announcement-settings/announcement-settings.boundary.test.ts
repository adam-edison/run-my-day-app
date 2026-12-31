import { describe, expect, inject, it } from 'vitest';

import { AnnouncementSettingsRepository } from '../../src/announcement-settings/announcement-settings.repository';
import {
  createAppDatabaseClient,
  createOwnerDatabaseClient,
} from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { DatabaseRoleRepository } from '../_repositories/database-role.repository';

describe('the announcement settings with PostgreSQL', () => {
  it('starts with the free time announcement on', async () => {
    const userId = await createTestUser();

    const saved = await createAppDatabaseClient().runAsUser({
      userId,
      run: transaction =>
        new AnnouncementSettingsRepository({
          databaseTransaction: transaction,
        }).findAnnouncementSettings(userId),
    });

    expect(saved).toEqual({ announcesFreeTime: true });
  });

  it('keeps the last of two saves', async () => {
    const userId = await createTestUser();

    const saved = await createAppDatabaseClient().runAsUser({
      userId,
      run: async transaction => {
        const repository = new AnnouncementSettingsRepository({ databaseTransaction: transaction });
        await repository.saveAnnouncementSettings({ announcesFreeTime: true }, userId);
        await repository.saveAnnouncementSettings({ announcesFreeTime: false }, userId);
        return repository.findAnnouncementSettings(userId);
      },
    });

    expect(saved).toEqual({ announcesFreeTime: false });
  });

  it('hides the settings of another user', async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();
    await database.runAsUser({
      userId: otherUserId,
      run: transaction =>
        new AnnouncementSettingsRepository({
          databaseTransaction: transaction,
        }).saveAnnouncementSettings({ announcesFreeTime: false }, otherUserId),
    });

    const seen = await database.runAsUser({
      userId,
      run: transaction =>
        new AnnouncementSettingsRepository({
          databaseTransaction: transaction,
        }).findAnnouncementSettings(otherUserId),
    });

    expect(seen).toEqual({ announcesFreeTime: true });
  });

  it('refuses settings saved for another user', async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();

    await expect(
      createAppDatabaseClient().runAsUser({
        userId,
        run: transaction =>
          new AnnouncementSettingsRepository({
            databaseTransaction: transaction,
          }).saveAnnouncementSettings({ announcesFreeTime: false }, otherUserId),
      })
    ).rejects.toMatchObject({ cause: { code: '42501' } });
  });

  it('lets the app role read, add, change, and delete the settings', async () => {
    const { DATABASE_APP_USER: appRole } = inject('databaseSettings');
    const roles = new DatabaseRoleRepository({ databaseClient: createOwnerDatabaseClient() });

    expect(await roles.findTableGrants(appRole, 'announcement_settings')).toEqual([
      { privilege: 'DELETE' },
      { privilege: 'INSERT' },
      { privilege: 'SELECT' },
      { privilege: 'UPDATE' },
    ]);
  });
});
