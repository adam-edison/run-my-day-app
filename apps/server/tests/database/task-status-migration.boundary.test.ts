import { describe, expect, it } from 'vitest';

import { DatabaseClient } from '../../src/database/database.client';
import { DatabasePoolClient } from '../../src/database/database-pool.client';
import { LoggerClientFake } from '../_fakes/logging/logger-client.fake';
import { createEmptyTestDatabase, migrateBefore } from '../_fixtures/database/migration-database';
import { migrateTestDatabase } from '../_fixtures/database/prepare-test-database';
import { toOwnerTestConfig } from '../_fixtures/server-config';
import { MigratedTaskRepository } from '../_repositories/migrated-task.repository';
import { TestUserRepository } from '../_repositories/test-user.repository';

describe('task status migration', () => {
  it('gives a task created before the migration and its step the Ready status', async () => {
    const settings = await createEmptyTestDatabase();
    await migrateBefore(settings, '20261212181649_task_status');
    const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
    const config = toOwnerTestConfig(settings);
    const databaseClient = new DatabaseClient({ config, databasePoolClient });
    const users = new TestUserRepository({ databaseClient });
    const tasks = new MigratedTaskRepository({ databaseClient });

    try {
      const userId = await users.createUser({ name: 'Test user', email: 'old@example.com' });
      const taskId = await tasks.insertTask({ userId, title: 'Water plants' });
      await tasks.insertStep({ userId, taskId, title: 'Water plants' });
      await migrateTestDatabase(settings);

      expect(await tasks.findStatuses(taskId)).toEqual([
        { item: 'task', status: 'ready' },
        { item: 'step', status: 'ready' },
      ]);
    } finally {
      await databaseClient.close();
    }
  });
});
