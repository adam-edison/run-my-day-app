import { describe, expect, it } from 'vitest';

import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { createTaskRepository } from '../_repositories/create-task-repository';

describe('task priority with PostgreSQL', () => {
  it('rejects a stored priority outside the fixed set', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();
    const steps = [
      {
        title: 'Pay rent',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    await expect(
      database.runAsUser({
        userId,
        run: transaction =>
          createTaskRepository(transaction).createTask({
            userId,
            due: null,
            repeat: null,
            title: 'Pay rent',
            status: 'ready',
            priority: 'critical' as 'urgent',
            categoryId: null,
            tagIds: [],
            groups: [],
            steps,
          }),
      })
    ).rejects.toMatchObject({ cause: { code: '23514', constraint: 'task_priority_is_known' } });
  });
});
