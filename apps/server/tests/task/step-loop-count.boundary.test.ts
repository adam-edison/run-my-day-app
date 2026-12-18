import { describe, expect, it } from 'vitest';

import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { TaskRepository } from '../../src/task/task.repository';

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
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
    ];

    const { task } = await database.runAsUser({
      userId,
      run: transaction =>
        new TaskRepository({ databaseTransaction: transaction }).createTask({
          userId,
          title: 'Push-ups',
          status: 'ready',
          priority: 'none',
          due: null,
          repeat: null,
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
            title: 'Push-ups',
            status: 'ready',
            priority: 'none',
            due: null,
            repeat: null,
            steps,
          }),
      })
    ).rejects.toMatchObject({
      cause: { code: '23514', constraint: 'step_loop_count_is_in_range' },
    });
  });
});
