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

describe('optional due and if missed migration', () => {
  it('makes a saved due date not optional and gives a repeat by due dates Owe all, in tasks and in History', async () => {
    const settings = await createEmptyTestDatabase();
    await migrateBefore(settings, '20270103181820_optional_due_and_if_missed');
    const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
    const config = toOwnerTestConfig(settings);
    const databaseClient = new DatabaseClient({ config, databasePoolClient });
    const users = new TestUserRepository({ databaseClient });
    const migratedTasks = new MigratedTaskRepository({ databaseClient });
    const tasks = new TestTaskRepository({ databaseClient });
    const rule = { frequency: 'daily', interval: 1, skipWeekends: false };
    const ends = { type: 'never' };

    try {
      const userId = await users.createUser({ name: 'Test user', email: 'old@example.com' });
      const taskId = await migratedTasks.insertRepeatingTask({
        userId,
        title: 'Push-ups',
        repeat: { type: 'dueDates', rule, ends },
      });
      await migratedTasks.insertRepeatEdit({
        userId,
        taskId,
        title: 'Push-ups',
        old: { type: 'completionDate', interval: 2, unit: 'days', ends },
        new: { type: 'dueDates', rule, ends },
      });
      await migrateBefore(settings, '20270103185640_run_tree');

      const changes = await migratedTasks.findRepeatChanges(taskId);
      await migrateTestDatabase(settings);
      const saved = await tasks.findTasks(userId);

      expect(saved.map(({ due, repeat }) => ({ due, repeat }))).toEqual([
        {
          due: { date: '2026-12-16', time: null, isOptional: false },
          repeat: { type: 'dueDates', rule, ifMissed: 'oweAll', ends },
        },
      ]);
      expect(changes).toEqual([
        {
          repeat: {
            old: { type: 'completionDate', interval: 2, unit: 'days', ends },
            new: { type: 'dueDates', rule, ifMissed: 'oweAll', ends },
          },
        },
      ]);
    } finally {
      await databaseClient.close();
    }
  });
});
