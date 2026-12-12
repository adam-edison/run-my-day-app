import { describe, expect, it } from 'vitest';

import { DatabaseClient } from '../../src/database/database.client';
import { DatabasePoolClient } from '../../src/database/database-pool.client';
import { LoggerClientFake } from '../_fakes/logging/logger-client.fake';
import { createEmptyTestDatabase, migrateBefore } from '../_fixtures/database/migration-database';
import { migrateTestDatabase } from '../_fixtures/database/prepare-test-database';
import { toOwnerTestConfig } from '../_fixtures/server-config';
import { MigratedTaskRepository } from '../_repositories/migrated-task.repository';
import { TestUserRepository } from '../_repositories/test-user.repository';

describe('step loop count migration', () => {
  it('gives a step and its logged step edit from before the migration a loop count of 1', async () => {
    const settings = await createEmptyTestDatabase();
    await migrateBefore(settings, '0011_step_loop_count');
    const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
    const config = toOwnerTestConfig(settings);
    const databaseClient = new DatabaseClient({ config, databasePoolClient });
    const users = new TestUserRepository({ databaseClient });
    const tasks = new MigratedTaskRepository({ databaseClient });

    try {
      const userId = await users.createUser({ name: 'Test user', email: 'old@example.com' });
      const taskId = await tasks.insertReadyTask({ userId, title: 'Workout' });
      const stepId = await tasks.insertStep({ userId, taskId, title: 'Push-ups' });
      await tasks.insertActivityEvent({
        userId,
        itemId: taskId,
        eventType: 'edited',
        changes: {
          steps: {
            old: [{ id: stepId, title: 'Workout', estimateSeconds: 300 }],
            new: [
              { id: stepId, title: 'Push-ups', estimateSeconds: 300 },
              { id: '0b9e8d7c-6a5b-4c3d-9e2f-1a0b9c8d7e6f', title: 'Squats', estimateSeconds: 60 },
            ],
          },
        },
      });
      await migrateTestDatabase(settings);

      expect(await tasks.findLoopCounts(taskId)).toEqual([{ loopCount: 1 }]);
      expect(await tasks.findActivityChanges(taskId)).toEqual([
        {
          changes: {
            steps: {
              old: [
                { id: stepId, title: 'Workout', estimateSeconds: 300, loopCount: 1, groupId: null },
              ],
              new: [
                {
                  id: stepId,
                  title: 'Push-ups',
                  estimateSeconds: 300,
                  loopCount: 1,
                  groupId: null,
                },
                {
                  id: '0b9e8d7c-6a5b-4c3d-9e2f-1a0b9c8d7e6f',
                  title: 'Squats',
                  estimateSeconds: 60,
                  loopCount: 1,
                  groupId: null,
                },
              ],
            },
          },
        },
      ]);
    } finally {
      await databaseClient.close();
    }
  });
});
