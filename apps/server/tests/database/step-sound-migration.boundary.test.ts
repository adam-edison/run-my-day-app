import { describe, expect, it } from 'vitest';

import { DatabaseClient } from '../../src/database/database.client';
import { DatabasePoolClient } from '../../src/database/database-pool.client';
import { LoggerClientFake } from '../_fakes/logging/logger-client.fake';
import { createEmptyTestDatabase, migrateBefore } from '../_fixtures/database/migration-database';
import { migrateTestDatabase } from '../_fixtures/database/prepare-test-database';
import { toOwnerTestConfig } from '../_fixtures/server-config';
import { MigratedAnnouncementRepository } from '../_repositories/migrated-announcement.repository';
import { TestUserRepository } from '../_repositories/test-user.repository';

describe('step sound migration', () => {
  it('gives a step saved before it only its announcement', async () => {
    const settings = await createEmptyTestDatabase();
    await migrateBefore(settings, '20270103192140_step_sound');
    const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
    const config = toOwnerTestConfig(settings);
    const databaseClient = new DatabaseClient({ config, databasePoolClient });
    const users = new TestUserRepository({ databaseClient });
    const items = new MigratedAnnouncementRepository({ databaseClient });

    try {
      const userId = await users.createUser({ name: 'Test user', email: 'old@example.com' });
      await items.insertTaskWithStep(userId, 'Shower');
      await migrateTestDatabase(settings);

      expect(await items.findStepSounds(userId)).toEqual([
        { title: 'Shower', type: 'announcement', hasIdOfStep: true, position: 0 },
      ]);
    } finally {
      await databaseClient.close();
    }
  });
});
