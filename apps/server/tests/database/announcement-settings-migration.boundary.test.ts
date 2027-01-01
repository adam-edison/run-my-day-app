import { describe, expect, it } from 'vitest';

import { DatabaseClient } from '../../src/database/database.client';
import { DatabasePoolClient } from '../../src/database/database-pool.client';
import { LoggerClientFake } from '../_fakes/logging/logger-client.fake';
import { createEmptyTestDatabase, migrateBefore } from '../_fixtures/database/migration-database';
import { migrateTestDatabase } from '../_fixtures/database/prepare-test-database';
import { toOwnerTestConfig } from '../_fixtures/server-config';
import { MigratedAnnouncementRepository } from '../_repositories/migrated-announcement.repository';
import { TestUserRepository } from '../_repositories/test-user.repository';

describe('announcement settings migration', () => {
  it('turns all four settings on for a step, a task, and a routine saved before it', async () => {
    const settings = await createEmptyTestDatabase();
    await migrateBefore(settings, '20270103185320_announcement_settings');
    const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
    const config = toOwnerTestConfig(settings);
    const databaseClient = new DatabaseClient({ config, databasePoolClient });
    const users = new TestUserRepository({ databaseClient });
    const items = new MigratedAnnouncementRepository({ databaseClient });

    try {
      const userId = await users.createUser({ name: 'Test user', email: 'old@example.com' });
      await items.insertTaskWithStep(userId, 'Shower');
      await items.insertRoutine(userId, 'Morning routine');
      await migrateTestDatabase(settings);

      expect(await items.findSettings(userId)).toEqual([
        { stepStart: true, resuming: true, routineStart: true, routineEnd: true },
      ]);
    } finally {
      await databaseClient.close();
    }
  });
});
