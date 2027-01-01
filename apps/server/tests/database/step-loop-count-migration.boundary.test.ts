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

describe('step loop count migration', () => {
  it('gives each saved step 1 loop, in its task and in the steps of History events', async () => {
    const settings = await createEmptyTestDatabase();
    await migrateBefore(settings, '20261222181649_step_loop_count');
    const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
    const config = toOwnerTestConfig(settings);
    const databaseClient = new DatabaseClient({ config, databasePoolClient });
    const users = new TestUserRepository({ databaseClient });
    const migratedTasks = new MigratedTaskRepository({ databaseClient });
    const tasks = new TestTaskRepository({ databaseClient });
    const stepId = '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7';
    const plank = { id: stepId, title: 'Plank', estimateSeconds: 60 };
    const squat = {
      id: '7f9b1d3e-5a7c-4e9f-b1c2-d3e4f5a6b7c8',
      title: 'Squat',
      estimateSeconds: 30,
    };

    try {
      const userId = await users.createUser({ name: 'Test user', email: 'old@example.com' });
      const taskId = await migratedTasks.insertReadyTaskWithNoPriority({ userId, title: 'Core' });
      await migratedTasks.insertReadyStep({ userId, taskId, title: 'Plank' });
      await migratedTasks.insertEvent({
        userId,
        itemType: 'task',
        itemId: taskId,
        eventType: 'added',
        changes: { title: { old: null, new: 'Core' }, steps: { old: null, new: [plank] } },
      });
      await migratedTasks.insertEvent({
        userId,
        itemType: 'task',
        itemId: taskId,
        eventType: 'edited',
        changes: { steps: { old: [plank], new: [plank, squat] } },
      });
      await migratedTasks.insertEvent({
        userId,
        itemType: 'step',
        itemId: stepId,
        eventType: 'added',
        changes: { title: { old: null, new: 'Plank' }, estimateSeconds: { old: null, new: 60 } },
      });
      await migratedTasks.insertEvent({
        userId,
        itemType: 'step',
        itemId: stepId,
        eventType: 'deleted',
        changes: { title: { old: 'Plank', new: null }, estimateSeconds: { old: 60, new: null } },
      });
      await migratedTasks.insertEvent({
        userId,
        itemType: 'step',
        itemId: stepId,
        eventType: 'edited',
        changes: { estimateSeconds: { old: 60, new: 90 } },
      });
      await migrateBefore(settings, '20270103185640_run_tree');

      const taskChanges = await migratedTasks.findEventChanges(taskId);
      const stepChanges = await migratedTasks.findEventChanges(stepId);
      await migrateTestDatabase(settings);
      const saved = await tasks.findTasks(userId);

      expect(saved.flatMap(({ steps }) => steps.map(({ loopCount }) => loopCount))).toEqual([1]);
      expect(taskChanges).toEqual([
        {
          eventType: 'added',
          changes: {
            title: { old: null, new: 'Core' },
            steps: { old: null, new: [{ ...plank, loopCount: 1, waitForDone: false }] },
          },
        },
        {
          eventType: 'edited',
          changes: {
            steps: {
              old: [{ ...plank, loopCount: 1, waitForDone: false }],
              new: [
                { ...plank, loopCount: 1, waitForDone: false },
                { ...squat, loopCount: 1, waitForDone: false },
              ],
            },
          },
        },
      ]);
      expect(stepChanges).toEqual([
        {
          eventType: 'added',
          changes: {
            title: { old: null, new: 'Plank' },
            estimateSeconds: { old: null, new: 60 },
            loopCount: { old: null, new: 1 },
            waitForDone: { old: null, new: false },
          },
        },
        {
          eventType: 'deleted',
          changes: {
            title: { old: 'Plank', new: null },
            estimateSeconds: { old: 60, new: null },
            loopCount: { old: 1, new: null },
            waitForDone: { old: false, new: null },
          },
        },
        { eventType: 'edited', changes: { estimateSeconds: { old: 60, new: 90 } } },
      ]);
    } finally {
      await databaseClient.close();
    }
  });
});
