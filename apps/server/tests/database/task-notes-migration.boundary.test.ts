import { describe, expect, it } from 'vitest';

import { DatabaseClient } from '../../src/database/database.client';
import { DatabasePoolClient } from '../../src/database/database-pool.client';
import { LoggerClientFake } from '../_fakes/logging/logger-client.fake';
import { createEmptyTestDatabase, migrateBefore } from '../_fixtures/database/migration-database';
import { migrateTestDatabase } from '../_fixtures/database/prepare-test-database';
import { toOwnerTestConfig } from '../_fixtures/server-config';
import { MigratedTaskRepository } from '../_repositories/migrated-task.repository';
import { TestUserRepository } from '../_repositories/test-user.repository';

describe('task notes migration', () => {
  it('gives a task created before the migration empty notes', async () => {
    const settings = await createEmptyTestDatabase();
    await migrateBefore(settings, '0006_step');
    const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
    const config = toOwnerTestConfig(settings);
    const databaseClient = new DatabaseClient({ config, databasePoolClient });
    const users = new TestUserRepository({ databaseClient });
    const tasks = new MigratedTaskRepository({ databaseClient });

    try {
      const userId = await users.createUser({ name: 'Test user', email: 'old@example.com' });
      const taskId = await tasks.insertTask({ userId, title: 'Fix sink' });
      await migrateTestDatabase(settings);

      expect(await tasks.findNotes(taskId)).toBe('');
    } finally {
      await databaseClient.close();
    }
  });
});
