import { describe, expect, it } from 'vitest';

import { DatabaseClient } from '../../src/database/database.client';
import { DatabasePoolClient } from '../../src/database/database-pool.client';
import { LoggerClientFake } from '../_fakes/logging/logger-client.fake';
import { createEmptyTestDatabase, migrateBefore } from '../_fixtures/database/migration-database';
import { migrateTestDatabase } from '../_fixtures/database/prepare-test-database';
import { toOwnerTestConfig } from '../_fixtures/server-config';
import { MigratedTaskRepository } from '../_repositories/migrated-task.repository';
import { TestUserRepository } from '../_repositories/test-user.repository';

describe('run tree migration', () => {
  it('deletes the older History, and keeps the tasks', async () => {
    const settings = await createEmptyTestDatabase();
    await migrateBefore(settings, '20270103185640_run_tree');
    const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
    const config = toOwnerTestConfig(settings);
    const databaseClient = new DatabaseClient({ config, databasePoolClient });
    const users = new TestUserRepository({ databaseClient });
    const tasks = new MigratedTaskRepository({ databaseClient });
    const itemId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

    try {
      const userId = await users.createUser({ name: 'Test user', email: 'old@example.com' });
      await tasks.insertReadyTaskWithNoPriority({ userId, title: 'Water plants' });
      await tasks.insertEvent({
        userId,
        itemType: 'task',
        itemId,
        eventType: 'statusChanged',
        changes: { status: { old: 'ready', new: 'done' } },
      });
      const before = await tasks.findEventChanges(itemId);
      await migrateTestDatabase(settings);

      expect(before).toHaveLength(1);
      expect(await tasks.findEventChanges(itemId)).toEqual([]);
      expect(await tasks.findTaskStatuses(userId)).toEqual([
        { title: 'Water plants', status: 'ready', statusBeforeDone: null },
      ]);
    } finally {
      await databaseClient.close();
    }
  });
});
