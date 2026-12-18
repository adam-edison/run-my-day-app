import { describe, expect, it } from 'vitest';

import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { toGroupStep } from '../_fixtures/task/group-step';
import { createTaskRepository } from '../_repositories/create-task-repository';

const roundId = '9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c5d';
const otherId = '1b2c3d4e-5f6a-4b7c-8d9e-1f2a3b4c5d6e';

describe('step groups with PostgreSQL', () => {
  it('saves the group Round around two steps and reads the task back with it', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();
    const groups = [{ id: roundId, name: 'Round', loopCount: 8 }];

    const found = await database.runAsUser({
      userId,
      run: async transaction => {
        const repository = createTaskRepository(transaction);
        const { task } = await repository.createTask({
          userId,
          title: 'Tabata',
          status: 'ready',
          priority: 'none',
          due: null,
          repeat: null,
          groups,
          steps: [
            toGroupStep('Work', roundId),
            toGroupStep('Rest', roundId),
            toGroupStep('Set break', null),
          ],
        });
        return repository.getTask({ id: task.id }, userId);
      },
    });

    expect(found.groups).toEqual(groups);
    expect(found.steps.map(step => [step.title, step.groupId])).toEqual([
      ['Work', roundId],
      ['Rest', roundId],
      ['Set break', null],
    ]);
  });

  it('removes the group when a later save has no groups', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();

    const found = await database.runAsUser({
      userId,
      run: async transaction => {
        const repository = createTaskRepository(transaction);
        const { task } = await repository.createTask({
          userId,
          title: 'Tabata',
          status: 'ready',
          priority: 'none',
          due: null,
          repeat: null,
          groups: [{ id: otherId, name: 'Round', loopCount: 8 }],
          steps: [toGroupStep('Work', otherId)],
        });
        await repository.updateTask(
          {
            id: task.id,
            title: 'Tabata',
            status: 'ready',
            priority: 'none',
            notes: '',
            due: null,
            repeat: null,
            lastCompletedAt: null,
            groups: [],
            steps: [toGroupStep('Work', null)],
          },
          userId
        );
        return repository.getTask({ id: task.id }, userId);
      },
    });

    expect(found.groups).toEqual([]);
    expect(found.steps.map(step => step.groupId)).toEqual([null]);
  });
});
