import { describe, expect, it } from 'vitest';

import { DatabaseClient } from '../../src/database/database.client';
import { DatabasePoolClient } from '../../src/database/database-pool.client';
import { LoggerClientFake } from '../_fakes/logging/logger-client.fake';
import {
  createEmptyTestDatabase,
  migrateBefore,
  MIGRATION_NAMES,
} from '../_fixtures/database/migration-database';
import { migrateTestDatabase } from '../_fixtures/database/prepare-test-database';
import { toOwnerTestConfig } from '../_fixtures/server-config';
import { MigratedTaskRepository } from '../_repositories/migrated-task.repository';
import { MigrationListRepository } from '../_repositories/migration-list.repository';
import { TestUserRepository } from '../_repositories/test-user.repository';

describe('migrations of the server database', () => {
  it.each([
    '20270103181820_optional_due_and_if_missed',
    '20270103181820_read_calendar_events',
    '20270103182000_step_groups',
    '20270103195321_rules_for_drizzle_1',
  ])('keep the data that Drizzle 0.45 saved before %s, and run once', async firstNewName => {
    const settings = await createEmptyTestDatabase();
    await migrateBefore(settings, firstNewName);
    const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
    const config = toOwnerTestConfig(settings);
    const databaseClient = new DatabaseClient({ config, databasePoolClient });
    const users = new TestUserRepository({ databaseClient });
    const tasks = new MigratedTaskRepository({ databaseClient });
    const migrationList = new MigrationListRepository({ databaseClient });

    try {
      const userId = await users.createUser({ name: 'Ada', email: 'ada@example.com' });
      await tasks.insertReadyTaskWithNoPriority({ userId, title: 'Pay rent' });
      await migrationList.removeColumnsOfDrizzle1();

      await migrateTestDatabase(settings);
      await migrateTestDatabase(settings);

      expect(await tasks.findTaskStatuses(userId)).toEqual([
        { title: 'Pay rent', status: 'ready', statusBeforeDone: null },
      ]);
      expect(await migrationList.findNames()).toEqual(MIGRATION_NAMES);
    } finally {
      await databaseClient.close();
    }
  });

  it('stop a test that names a migration that does not exist', async () => {
    const settings = await createEmptyTestDatabase();

    const migration = migrateBefore(settings, '20270103192140_step_sounds');

    await expect(migration).rejects.toThrow('No migration is named 20270103192140_step_sounds');
  });
});
