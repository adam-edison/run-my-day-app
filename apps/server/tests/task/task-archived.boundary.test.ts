import { describe, expect, it } from 'vitest';

import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { TaskRepository } from '../../src/task/task.repository';

describe('archived tasks with PostgreSQL', () => {
  it('stores and reads back a task with the Archived status', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();
    const steps = [
      {
        title: 'Old report',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
    ];

    const saved = await database.runAsUser({
      userId,
      run: async transaction => {
        const repository = new TaskRepository({ databaseTransaction: transaction });
        const { task } = await repository.createTask({
          userId,
          due: null,
          repeat: null,
          title: 'Old report',
          status: 'archived',
          priority: 'none',
          steps,
        });
        return repository.getTask({ id: task.id }, userId);
      },
    });

    expect([saved.title, saved.status]).toEqual(['Old report', 'archived']);
  });
});
