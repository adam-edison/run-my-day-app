import { describe, expect, it } from 'vitest';

import { DatabaseClient } from '../../src/database/database.client';
import { DatabasePoolClient } from '../../src/database/database-pool.client';
import { LoggerClientFake } from '../_fakes/logging/logger-client.fake';
import { createEmptyTestDatabase, migrateBefore } from '../_fixtures/database/migration-database';
import { migrateTestDatabase } from '../_fixtures/database/prepare-test-database';
import { toOwnerTestConfig } from '../_fixtures/server-config';
import { MigratedTaskRepository } from '../_repositories/migrated-task.repository';
import { TestUserRepository } from '../_repositories/test-user.repository';

describe('step group migration', () => {
  it('puts a step and its logged steps from before the migration in no group', async () => {
    const settings = await createEmptyTestDatabase();
    await migrateBefore(settings, '0012_step_group');
    const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
    const config = toOwnerTestConfig(settings);
    const databaseClient = new DatabaseClient({ config, databasePoolClient });
    const users = new TestUserRepository({ databaseClient });
    const tasks = new MigratedTaskRepository({ databaseClient });

    try {
      const userId = await users.createUser({ name: 'Test user', email: 'old@example.com' });
      const taskId = await tasks.insertReadyTask({ userId, title: 'Workout' });
      const stepId = await tasks.insertLoopedStep({ userId, taskId, title: 'Push-ups' });
      await tasks.insertActivityEvent({
        userId,
        itemId: taskId,
        eventType: 'edited',
        changes: {
          steps: {
            old: [{ id: stepId, title: 'Workout', estimateSeconds: 300, loopCount: 1 }],
            new: [{ id: stepId, title: 'Push-ups', estimateSeconds: 300, loopCount: 3 }],
          },
        },
      });
      await migrateTestDatabase(settings);

      expect(await tasks.findGroupIds(taskId)).toEqual([{ groupId: null }]);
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
                  loopCount: 3,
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

  it('gives a logged task delete from before the migration an empty list of old groups', async () => {
    const settings = await createEmptyTestDatabase();
    await migrateBefore(settings, '0012_step_group');
    const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
    const config = toOwnerTestConfig(settings);
    const databaseClient = new DatabaseClient({ config, databasePoolClient });
    const users = new TestUserRepository({ databaseClient });
    const tasks = new MigratedTaskRepository({ databaseClient });

    try {
      const userId = await users.createUser({ name: 'Test user', email: 'old@example.com' });
      const itemId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
      const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
      await tasks.insertActivityEvent({
        userId,
        itemId,
        eventType: 'deleted',
        changes: {
          title: { old: 'Pay rent', new: null },
          steps: {
            old: [{ id: stepId, title: 'Pay rent', estimateSeconds: 300, loopCount: 1 }],
            new: null,
          },
        },
      });
      await migrateTestDatabase(settings);

      expect(await tasks.findActivityChanges(itemId)).toEqual([
        {
          changes: {
            title: { old: 'Pay rent', new: null },
            steps: {
              old: [
                {
                  id: stepId,
                  title: 'Pay rent',
                  estimateSeconds: 300,
                  loopCount: 1,
                  groupId: null,
                },
              ],
              new: null,
            },
            groups: { old: [], new: null },
          },
        },
      ]);
    } finally {
      await databaseClient.close();
    }
  });
});
