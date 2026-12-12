import { describe, expect, it } from 'vitest';

import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { TestStepRepository } from '../_repositories/test-step.repository';
import { StepGroupRepository } from '../../src/task/step-group.repository';
import { TaskRepository } from '../../src/task/task.repository';

describe('tasks with PostgreSQL', () => {
  it('rejects a step insert for another user', async () => {
    const userId = await createTestUser();
    const otherUserId = await createTestUser();
    const database = createAppDatabaseClient();
    const task = await database.runAsUser({
      userId,
      run: transaction =>
        new TaskRepository({
          databaseTransaction: transaction,
          stepGroupRepository: new StepGroupRepository({ databaseTransaction: transaction }),
        }).createTask({
          userId,
          title: 'Pay rent',
          status: 'ready',
          priority: 'none',
          steps: [
            {
              title: 'Pay rent',
              estimateSeconds: 300,
              loopCount: 1,
              status: 'ready',
              timeSpentSeconds: null,
              groupId: null,
            },
          ],
          groups: [],
        }),
    });
    const steps = new TestStepRepository({ databaseClient: database });

    await expect(
      steps.createStepAsUser({ queryUserId: userId, rowOwnerId: otherUserId, taskId: task.id })
    ).rejects.toMatchObject({ cause: { code: '42501' } });
  });

  it('rejects an empty stored title', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();

    await expect(
      database.runAsUser({
        userId,
        run: transaction =>
          new TaskRepository({
            databaseTransaction: transaction,
            stepGroupRepository: new StepGroupRepository({ databaseTransaction: transaction }),
          }).createTask({
            userId,
            title: '',
            status: 'ready',
            priority: 'none',
            steps: [
              {
                title: 'Pay rent',
                estimateSeconds: 300,
                loopCount: 1,
                status: 'ready',
                timeSpentSeconds: null,
                groupId: null,
              },
            ],
            groups: [],
          }),
      })
    ).rejects.toMatchObject({ cause: { code: '23514', constraint: 'task_title_is_nonblank' } });
  });
});
