import { describe, expect, it } from 'vitest';

import { DatabaseClient } from '../../src/database/database.client';
import { DatabasePoolClient } from '../../src/database/database-pool.client';
import { LoggerClientFake } from '../_fakes/logging/logger-client.fake';
import { createEmptyTestDatabase, migrateBefore } from '../_fixtures/database/migration-database';
import { migrateTestDatabase } from '../_fixtures/database/prepare-test-database';
import { toOwnerTestConfig } from '../_fixtures/server-config';
import { MigratedCompletionRepository } from '../_repositories/migrated-completion.repository';
import { MigratedTaskRepository } from '../_repositories/migrated-task.repository';
import { TestUserRepository } from '../_repositories/test-user.repository';

describe('drop Inbox status migration', () => {
  it('moves tasks, their status before Done, and saved completions from Inbox to Ready', async () => {
    const settings = await createEmptyTestDatabase();
    await migrateBefore(settings, '20270103184140_drop_inbox_status');
    const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
    const config = toOwnerTestConfig(settings);
    const databaseClient = new DatabaseClient({ config, databasePoolClient });
    const users = new TestUserRepository({ databaseClient });
    const tasks = new MigratedTaskRepository({ databaseClient });
    const completions = new MigratedCompletionRepository({ databaseClient });

    try {
      const userId = await users.createUser({ name: 'Test user', email: 'old@example.com' });
      await tasks.insertTaskWithStatus({
        userId,
        title: 'inbox',
        status: 'inbox',
        statusBeforeDone: null,
      });
      await tasks.insertTaskWithStatus({
        userId,
        title: 'Buy milk',
        status: 'done',
        statusBeforeDone: 'inbox',
      });
      await tasks.insertTaskWithStatus({
        userId,
        title: 'Pay rent',
        status: 'done',
        statusBeforeDone: 'started',
      });
      await completions.insertCompletion({
        userId,
        completion: {
          before: { status: 'inbox', completionCount: 0 },
          after: { status: 'done', statusBeforeDone: 'inbox', completionCount: 1 },
        },
      });
      await migrateTestDatabase(settings);

      expect(await tasks.findTaskStatuses(userId)).toEqual([
        { title: 'Buy milk', status: 'done', statusBeforeDone: 'ready' },
        { title: 'Pay rent', status: 'done', statusBeforeDone: 'started' },
        { title: 'inbox', status: 'ready', statusBeforeDone: null },
      ]);
      expect(await completions.findCompletions(userId)).toEqual([
        {
          before: { status: 'ready', completionCount: 0 },
          after: { status: 'done', statusBeforeDone: 'ready', completionCount: 1 },
        },
      ]);
    } finally {
      await databaseClient.close();
    }
  });

  it('removes the History entries between Inbox and Ready, and names Ready in the others', async () => {
    const settings = await createEmptyTestDatabase();
    await migrateBefore(settings, '20270103184140_drop_inbox_status');
    const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
    const config = toOwnerTestConfig(settings);
    const databaseClient = new DatabaseClient({ config, databasePoolClient });
    const users = new TestUserRepository({ databaseClient });
    const tasks = new MigratedTaskRepository({ databaseClient });
    const toReady = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const toInbox = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const toStarted = 'a1b2c3d4-0000-4000-8000-000000000001';

    try {
      const userId = await users.createUser({ name: 'Test user', email: 'old@example.com' });
      const event = { userId, itemType: 'task' as const, eventType: 'statusChanged' };
      await tasks.insertEvent({
        ...event,
        itemId: toReady,
        eventType: 'added',
        changes: { status: { old: null, new: 'inbox' } },
      });
      await tasks.insertEvent({
        ...event,
        itemId: toReady,
        changes: { status: { old: 'inbox', new: 'ready' } },
      });
      await tasks.insertEvent({
        ...event,
        itemId: toInbox,
        changes: { status: { old: 'ready', new: 'inbox' } },
      });
      await tasks.insertEvent({
        ...event,
        itemId: toStarted,
        changes: { status: { old: 'inbox', new: 'started' } },
      });
      await migrateBefore(settings, '20270103185640_run_tree');

      expect(await tasks.findEventChanges(toReady)).toEqual([
        { eventType: 'added', changes: { status: { old: null, new: 'ready' } } },
      ]);
      expect(await tasks.findEventChanges(toInbox)).toEqual([]);
      expect(await tasks.findEventChanges(toStarted)).toEqual([
        { eventType: 'statusChanged', changes: { status: { old: 'ready', new: 'started' } } },
      ]);
    } finally {
      await databaseClient.close();
    }
  });

  it('names Ready in view filters that match Inbox, and removes the conditions that leave out Inbox', async () => {
    const settings = await createEmptyTestDatabase();
    await migrateBefore(settings, '20270103184140_drop_inbox_status');
    const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
    const config = toOwnerTestConfig(settings);
    const databaseClient = new DatabaseClient({ config, databasePoolClient });
    const users = new TestUserRepository({ databaseClient });
    const tasks = new MigratedTaskRepository({ databaseClient });
    const status = { type: 'condition', property: 'status' };
    const title = { type: 'condition', property: 'title', operator: 'is', value: 'inbox' };
    const emptyGroup = { type: 'group', match: 'any', conditions: [] };

    try {
      const userId = await users.createUser({ name: 'Test user', email: 'old@example.com' });
      const mixedViewId = await tasks.insertTaskView({
        userId,
        name: 'Mixed',
        filter: {
          type: 'group',
          match: 'all',
          conditions: [
            { ...status, operator: 'is', value: 'inbox' },
            { ...status, operator: 'isNot', value: 'inbox' },
            title,
            { ...status, operator: 'isAnyOf', value: ['inbox', 'started', 'ready'] },
            {
              type: 'group',
              match: 'any',
              conditions: [
                { ...status, operator: 'isNoneOf', value: ['inbox', 'done'] },
                {
                  type: 'group',
                  match: 'all',
                  conditions: [{ ...status, operator: 'isNoneOf', value: ['inbox'] }],
                },
              ],
            },
            emptyGroup,
          ],
        },
      });
      const openViewId = await tasks.insertTaskView({
        userId,
        name: 'Not in the Inbox',
        filter: {
          type: 'group',
          match: 'all',
          conditions: [{ ...status, operator: 'isNot', value: 'inbox' }],
        },
      });
      await migrateTestDatabase(settings);

      expect(await tasks.findTaskViewFilters(mixedViewId)).toEqual([
        {
          filter: {
            type: 'group',
            match: 'all',
            conditions: [
              { ...status, operator: 'is', value: 'ready' },
              title,
              { ...status, operator: 'isAnyOf', value: ['ready', 'started'] },
              {
                type: 'group',
                match: 'any',
                conditions: [{ ...status, operator: 'isNoneOf', value: ['done'] }],
              },
              emptyGroup,
            ],
          },
        },
      ]);
      expect(await tasks.findTaskViewFilters(openViewId)).toEqual([
        { filter: { type: 'group', match: 'all', conditions: [] } },
      ]);
    } finally {
      await databaseClient.close();
    }
  });
});
