import { describe, expect, it } from 'vitest';

import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { createTaskRepository } from '../_repositories/create-task-repository';

describe('step loop count with PostgreSQL', () => {
  it.each([1, 999])('saves %i loops', async loopCount => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();
    const steps = [
      {
        title: '10 push-ups',
        estimateSeconds: 120,
        loopCount,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    const { task } = await database.runAsUser({
      userId,
      run: transaction =>
        createTaskRepository(transaction).createTask({
          userId,
          title: 'Push-ups',
          status: 'ready',
          priority: 'none',
          categoryId: null,
          tagIds: [],
          due: null,
          repeat: null,
          groups: [],
          steps,
        }),
    });

    expect(task.steps[0]?.loopCount).toBe(loopCount);
  });

  it.each([0, 1000])('rejects %i loops', async loopCount => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();
    const steps = [
      {
        title: '10 push-ups',
        estimateSeconds: 120,
        loopCount,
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
            title: 'Push-ups',
            status: 'ready',
            priority: 'none',
            categoryId: null,
            tagIds: [],
            due: null,
            repeat: null,
            groups: [],
            steps,
          }),
      })
    ).rejects.toMatchObject({
      cause: { code: '23514', constraint: 'step_loop_count_is_in_range' },
    });
  });
});
