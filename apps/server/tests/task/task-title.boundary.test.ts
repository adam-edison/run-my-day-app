import { describe, expect, it } from 'vitest';

import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { createTaskRepository } from '../_repositories/create-task-repository';

describe('task titles with PostgreSQL', () => {
  it('rejects an empty stored title', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();

    await expect(
      database.runAsUser({
        userId,
        run: transaction =>
          createTaskRepository(transaction).createTask({
            userId,
            due: null,
            repeat: null,
            title: '',
            status: 'ready',
            priority: 'none',
            categoryId: null,
            tagIds: [],
            groups: [],
            steps: [
              {
                title: 'Pay rent',
                estimateSeconds: 300,
                loopCount: 1,
                waitForDone: false,
                groupId: null,
                status: 'ready',
                timeSpentSeconds: null,
                finishedRounds: 0,
                finishedLoops: 0,
              },
            ],
          }),
      })
    ).rejects.toMatchObject({ cause: { code: '23514', constraint: 'task_title_is_nonblank' } });
  });
});
