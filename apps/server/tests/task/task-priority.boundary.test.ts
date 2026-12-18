import { describe, expect, it } from 'vitest';

import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { TaskRepository } from '../../src/task/task.repository';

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
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
    ];

    await expect(
      database.runAsUser({
        userId,
        run: transaction =>
          new TaskRepository({ databaseTransaction: transaction }).createTask({
            userId,
            due: null,
            repeat: null,
            title: 'Pay rent',
            status: 'ready',
            priority: 'critical' as 'urgent',
            steps,
          }),
      })
    ).rejects.toMatchObject({ cause: { code: '23514', constraint: 'task_priority_is_known' } });
  });
});
