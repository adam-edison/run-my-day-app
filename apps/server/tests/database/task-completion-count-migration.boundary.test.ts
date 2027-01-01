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

describe('task completion count migration', () => {
  it('counts each Done event of a task in History, and gives a task never done 0 completions', async () => {
    const settings = await createEmptyTestDatabase();
    await migrateBefore(settings, '20270103182500_task_completion_count');
    const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
    const config = toOwnerTestConfig(settings);
    const databaseClient = new DatabaseClient({ config, databasePoolClient });
    const users = new TestUserRepository({ databaseClient });
    const migratedTasks = new MigratedTaskRepository({ databaseClient });
    const tasks = new TestTaskRepository({ databaseClient });
    const repeat = {
      type: 'dueDates',
      rule: { frequency: 'weekly', interval: 1, days: ['wednesday'] },
      ends: { type: 'never' },
    };

    try {
      const userId = await users.createUser({ name: 'Test user', email: 'old@example.com' });
      const plantsId = await migratedTasks.insertRepeatingTask({
        userId,
        title: 'Water the plants',
        repeat,
      });
      await migratedTasks.insertRepeatingTask({ userId, title: 'Clean the gutters', repeat });
      await migratedTasks.insertStatusEvent({
        userId,
        taskId: plantsId,
        status: 'done',
        occurredAt: '2026-12-09T15:00:00.000Z',
      });
      await migratedTasks.insertStatusEvent({
        userId,
        taskId: plantsId,
        status: 'done',
        occurredAt: '2026-12-16T15:00:00.000Z',
      });
      await migratedTasks.insertStatusEvent({
        userId,
        taskId: plantsId,
        status: 'started',
        occurredAt: '2026-12-17T15:00:00.000Z',
      });
      await migrateTestDatabase(settings);

      const saved = await tasks.findTasks(userId);

      expect(saved.map(({ title, completionCount }) => ({ title, completionCount }))).toEqual([
        { title: 'Water the plants', completionCount: 2 },
        { title: 'Clean the gutters', completionCount: 0 },
      ]);
    } finally {
      await databaseClient.close();
    }
  });
});
