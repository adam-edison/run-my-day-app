import { describe, expect, it } from 'vitest';

import { DatabaseClient } from '../../src/database/database.client';
import { DatabasePoolClient } from '../../src/database/database-pool.client';
import { LoggerClientFake } from '../_fakes/logging/logger-client.fake';
import { createEmptyTestDatabase, migrateBefore } from '../_fixtures/database/migration-database';
import { migrateTestDatabase } from '../_fixtures/database/prepare-test-database';
import { toOwnerTestConfig } from '../_fixtures/server-config';
import { MigratedTaskRepository } from '../_repositories/migrated-task.repository';
import { TestUserRepository } from '../_repositories/test-user.repository';

describe('task status without Backlog migration', () => {
  it('moves a Backlog task, its status events, and saved view filters that name Backlog to Inbox', async () => {
    const settings = await createEmptyTestDatabase();
    await migrateBefore(settings, '0023_task_status_without_backlog');
    const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
    const config = toOwnerTestConfig(settings);
    const databaseClient = new DatabaseClient({ config, databasePoolClient });
    const users = new TestUserRepository({ databaseClient });
    const tasks = new MigratedTaskRepository({ databaseClient });
    const filter = {
      type: 'group',
      match: 'any',
      conditions: [
        { type: 'condition', property: 'status', operator: 'is', value: 'backlog' },
        { type: 'condition', property: 'title', operator: 'is', value: 'backlog' },
        {
          type: 'group',
          match: 'all',
          conditions: [
            {
              type: 'condition',
              property: 'status',
              operator: 'isAnyOf',
              value: ['ready', 'backlog', 'inbox'],
            },
          ],
        },
      ],
    };

    try {
      const userId = await users.createUser({ name: 'Test user', email: 'old@example.com' });
      const taskId = await tasks.insertBacklogTask({ userId, title: 'Fix sink' });
      await tasks.insertEvent({
        userId,
        itemType: 'task',
        itemId: taskId,
        eventType: 'statusChanged',
        changes: { status: { old: 'ready', new: 'backlog' } },
      });
      await tasks.insertEvent({
        userId,
        itemType: 'task',
        itemId: taskId,
        eventType: 'deleted',
        changes: { status: { old: 'backlog', new: null } },
      });
      const viewId = await tasks.insertTaskView({ userId, name: 'Someday', filter });
      await migrateTestDatabase(settings);

      expect(await tasks.findStatuses(taskId)).toEqual([{ item: 'task', status: 'inbox' }]);
      expect(await tasks.findEventChanges(taskId)).toEqual([
        { eventType: 'deleted', changes: { status: { old: 'inbox', new: null } } },
        { eventType: 'statusChanged', changes: { status: { old: 'ready', new: 'inbox' } } },
      ]);
      expect(await tasks.findTaskViewFilters(viewId)).toEqual([
        {
          filter: {
            type: 'group',
            match: 'any',
            conditions: [
              { type: 'condition', property: 'status', operator: 'is', value: 'inbox' },
              { type: 'condition', property: 'title', operator: 'is', value: 'backlog' },
              {
                type: 'group',
                match: 'all',
                conditions: [
                  {
                    type: 'condition',
                    property: 'status',
                    operator: 'isAnyOf',
                    value: ['ready', 'inbox'],
                  },
                ],
              },
            ],
          },
        },
      ]);
    } finally {
      await databaseClient.close();
    }
  });
});
