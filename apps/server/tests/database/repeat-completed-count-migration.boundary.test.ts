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

describe('repeat completed count migration', () => {
  it('keeps the number of an end after 3 times and counts no completions, in tasks and in History', async () => {
    const settings = await createEmptyTestDatabase();
    await migrateBefore(settings, '20261219181649_repeat_completed_count');
    const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
    const config = toOwnerTestConfig(settings);
    const databaseClient = new DatabaseClient({ config, databasePoolClient });
    const users = new TestUserRepository({ databaseClient });
    const migratedTasks = new MigratedTaskRepository({ databaseClient });
    const tasks = new TestTaskRepository({ databaseClient });
    const rule = { frequency: 'daily', interval: 1, skipWeekends: false };

    try {
      const userId = await users.createUser({ name: 'Test user', email: 'old@example.com' });
      const taskId = await migratedTasks.insertRepeatingTask({
        userId,
        title: 'Antibiotics',
        repeat: {
          type: 'dueDates',
          ifMissed: 'oweAll',
          rule,
          ends: { type: 'afterCount', count: 3 },
        },
      });
      await migratedTasks.insertRepeatEdit({
        userId,
        taskId,
        title: 'Antibiotics',
        old: { type: 'dueDates', ifMissed: 'oweAll', rule, ends: { type: 'afterCount', count: 3 } },
        new: { type: 'dueDates', ifMissed: 'oweAll', rule, ends: { type: 'afterCount', count: 2 } },
      });
      await migrateBefore(settings, '20270103185640_run_tree');

      const changes = await migratedTasks.findRepeatChanges(taskId);
      await migrateTestDatabase(settings);
      const saved = await tasks.findTasks(userId);

      expect(saved.map(({ repeat }) => repeat)).toEqual([
        {
          type: 'dueDates',
          ifMissed: 'oweAll',
          rule,
          ends: { type: 'afterCount', count: 3, completedCount: 0 },
        },
      ]);
      expect(changes).toEqual([
        {
          repeat: {
            old: {
              type: 'dueDates',
              ifMissed: 'oweAll',
              rule,
              ends: { type: 'afterCount', count: 3, completedCount: 0 },
            },
            new: {
              type: 'dueDates',
              ifMissed: 'oweAll',
              rule,
              ends: { type: 'afterCount', count: 2, completedCount: 0 },
            },
          },
        },
      ]);
    } finally {
      await databaseClient.close();
    }
  });
});
