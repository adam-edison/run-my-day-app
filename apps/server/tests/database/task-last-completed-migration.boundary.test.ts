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

describe('task last completed migration', () => {
  it('gives each task the time of its latest Done event in History, and a task never done no time', async () => {
    const settings = await createEmptyTestDatabase();
    await migrateBefore(settings, '0021_task_last_completed_at');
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
        itemType: 'task',
        itemId: plantsId,
        status: 'done',
        occurredAt: '2026-12-09T15:00:00.000Z',
      });
      await migratedTasks.insertStatusEvent({
        userId,
        itemType: 'task',
        itemId: plantsId,
        status: 'done',
        occurredAt: '2026-12-16T15:00:00.000Z',
      });
      await migratedTasks.insertStatusEvent({
        userId,
        itemType: 'task',
        itemId: plantsId,
        status: 'started',
        occurredAt: '2026-12-17T15:00:00.000Z',
      });
      await migrateTestDatabase(settings);

      const saved = await tasks.findTasks(userId);

      expect(saved.map(({ title, lastCompletedAt }) => ({ title, lastCompletedAt }))).toEqual([
        { title: 'Water the plants', lastCompletedAt: '2026-12-16T15:00:00.000Z' },
        { title: 'Clean the gutters', lastCompletedAt: null },
      ]);
    } finally {
      await databaseClient.close();
    }
  });
});
