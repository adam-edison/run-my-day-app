import { describe, expect, it } from 'vitest';

import { DatabaseClient } from '../../src/database/database.client';
import { DatabasePoolClient } from '../../src/database/database-pool.client';
import { LoggerClientFake } from '../_fakes/logging/logger-client.fake';
import { createEmptyTestDatabase, migrateBefore } from '../_fixtures/database/migration-database';
import { migrateTestDatabase } from '../_fixtures/database/prepare-test-database';
import { toOwnerTestConfig } from '../_fixtures/server-config';
import { MigratedTaskRepository } from '../_repositories/migrated-task.repository';
import { TestTaskRepository } from '../_repositories/test-task.repository';
import { TestUserRepository } from '../_repositories/test-user.repository';

describe('task notes migration', () => {
  it('gives a task created before the migration empty notes', async () => {
    const settings = await createEmptyTestDatabase();
    await migrateBefore(settings, '20261224181649_task_notes');
    const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
    const config = toOwnerTestConfig(settings);
    const databaseClient = new DatabaseClient({ config, databasePoolClient });
    const users = new TestUserRepository({ databaseClient });
    const migratedTasks = new MigratedTaskRepository({ databaseClient });
    const tasks = new TestTaskRepository({ databaseClient });

    try {
      const userId = await users.createUser({ name: 'Test user', email: 'old@example.com' });
      await migratedTasks.insertReadyTaskWithNoPriority({ userId, title: 'Fix sink' });
      await migrateTestDatabase(settings);

      const saved = await tasks.findTasks(userId);

      expect(saved.map(({ title, notes }) => ({ title, notes }))).toEqual([
        { title: 'Fix sink', notes: '' },
      ]);
    } finally {
      await databaseClient.close();
    }
  });
});
