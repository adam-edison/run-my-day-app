import { describe, expect, it } from 'vitest';

import { DatabaseClient } from '../../src/database/database.client';
import { DatabasePoolClient } from '../../src/database/database-pool.client';
import { LoggerClientFake } from '../_fakes/logging/logger-client.fake';
import { createEmptyTestDatabase, migrateBefore } from '../_fixtures/database/migration-database';
import { migrateTestDatabase } from '../_fixtures/database/prepare-test-database';
import { toOwnerTestConfig } from '../_fixtures/server-config';
import { MigratedTaskRepository } from '../_repositories/migrated-task.repository';
import { TestUserRepository } from '../_repositories/test-user.repository';

describe('repeat migration', () => {
  it('gives a saved repeat rule and its activity log entry stay overdue and no end', async () => {
    const settings = await createEmptyTestDatabase();
    await migrateBefore(settings, '0012_repeat_dates_if_missed_and_ends');
    const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
    const config = toOwnerTestConfig(settings);
    const databaseClient = new DatabaseClient({ config, databasePoolClient });
    const users = new TestUserRepository({ databaseClient });
    const tasks = new MigratedTaskRepository({ databaseClient });
    const repeat = { rule: { frequency: 'daily', interval: 7 }, basis: 'dueDate' };

    try {
      const userId = await users.createUser({ name: 'Test user', email: 'repeat@example.com' });
      const taskId = await tasks.insertRepeatTask({ userId, title: 'Water plants', repeat });
      await tasks.insertRepeatEvent({ userId, taskId, repeat });
      await migrateTestDatabase(settings);

      const migrated = {
        type: 'rule',
        rule: { frequency: 'daily', interval: 7 },
        basis: 'dueDate',
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      };
      expect(await tasks.findRepeats(taskId)).toEqual([
        { taskRepeat: migrated, eventRepeat: { old: null, new: migrated } },
      ]);
    } finally {
      await databaseClient.close();
    }
  });
});
