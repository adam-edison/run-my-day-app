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

describe('step wait for done migration', () => {
  it('turns wait for done off for each saved step and in the step and task events of History', async () => {
    const settings = await createEmptyTestDatabase();
    await migrateBefore(settings, '20261231181650_step_wait_for_done');
    const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
    const config = toOwnerTestConfig(settings);
    const databaseClient = new DatabaseClient({ config, databasePoolClient });
    const users = new TestUserRepository({ databaseClient });
    const migratedTasks = new MigratedTaskRepository({ databaseClient });
    const tasks = new TestTaskRepository({ databaseClient });
    const stepId = '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7';
    const added = {
      title: { old: null, new: 'Pack gym bag' },
      estimateSeconds: { old: null, new: 300 },
      loopCount: { old: null, new: 1 },
      groupId: null,
    };
    const deleted = {
      title: { old: 'Pack gym bag', new: null },
      estimateSeconds: { old: 300, new: null },
      loopCount: { old: 1, new: null },
    };
    const taskStep = {
      id: stepId,
      title: 'Pack gym bag',
      estimateSeconds: 300,
      loopCount: 1,
      groupId: null,
    };
    const taskAdded = { title: { old: null, new: 'Gym' }, steps: { old: null, new: [taskStep] } };

    try {
      const userId = await users.createUser({ name: 'Test user', email: 'old@example.com' });
      const taskId = await migratedTasks.insertReadyTaskWithNoPriority({ userId, title: 'Gym' });
      await migratedTasks.insertReadyStepWithOneLoop({ userId, taskId, title: 'Pack gym bag' });
      await migratedTasks.insertEvent({
        userId,
        itemType: 'step',
        itemId: stepId,
        eventType: 'added',
        changes: added,
      });
      await migratedTasks.insertEvent({
        userId,
        itemType: 'step',
        itemId: stepId,
        eventType: 'deleted',
        changes: deleted,
      });
      await migratedTasks.insertEvent({
        userId,
        itemType: 'step',
        itemId: stepId,
        eventType: 'edited',
        changes: { loopCount: { old: 1, new: 3 } },
      });
      await migratedTasks.insertEvent({
        userId,
        itemType: 'task',
        itemId: taskId,
        eventType: 'added',
        changes: taskAdded,
      });
      await migrateBefore(settings, '20270103185640_run_tree');

      const stepChanges = await migratedTasks.findEventChanges(stepId);
      const taskChanges = await migratedTasks.findEventChanges(taskId);
      await migrateTestDatabase(settings);
      const saved = await tasks.findTasks(userId);

      expect(saved.flatMap(({ steps }) => steps.map(({ waitForDone }) => waitForDone))).toEqual([
        false,
      ]);
      expect(stepChanges).toEqual([
        { eventType: 'added', changes: { ...added, waitForDone: { old: null, new: false } } },
        { eventType: 'deleted', changes: { ...deleted, waitForDone: { old: false, new: null } } },
        { eventType: 'edited', changes: { loopCount: { old: 1, new: 3 } } },
      ]);
      expect(taskChanges).toEqual([
        {
          eventType: 'added',
          changes: {
            ...taskAdded,
            steps: { old: null, new: [{ ...taskStep, waitForDone: false, groupId: null }] },
          },
        },
      ]);
    } finally {
      await databaseClient.close();
    }
  });
});
