import { describe, expect, it } from 'vitest';

import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { toGroupStep } from '../_fixtures/task/group-step';
import { createTaskRepository } from '../_repositories/create-task-repository';

const roundId = '9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c5d';
const startedId = '2c3d4e5f-6a7b-4c8d-9e0f-3a4b5c6d7e8f';
const emptyId = '3d4e5f6a-7b8c-4d9e-8f1a-4b5c6d7e8f9a';
const otherId = '1b2c3d4e-5f6a-4b7c-8d9e-1f2a3b4c5d6e';

describe('step groups with PostgreSQL', () => {
  it('saves the group Round around two steps and reads the task back with it', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();
    const groups = [{ id: roundId, name: 'Round', loopCount: 8, position: 0 }];

    const found = await database.runAsUser({
      userId,
      run: async transaction => {
        const repository = createTaskRepository(transaction);
        const { task } = await repository.createTask({
          userId,
          title: 'Tabata',
          status: 'ready',
          priority: 'none',
          categoryId: null,
          tagIds: [],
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

  it('gives a group a new ID when another task already has its ID, and keeps its steps in it', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();
    const takenId = '4e5f6a7b-8c9d-4e0f-9a1b-5c6d7e8f9a0b';

    const [first, second] = await database.runAsUser({
      userId,
      run: async transaction => {
        const repository = createTaskRepository(transaction);
        const newTask = {
          userId,
          title: 'Tabata',
          status: 'ready' as const,
          priority: 'none' as const,
          categoryId: null,
          tagIds: [],
          due: null,
          repeat: null,
          groups: [{ id: takenId, name: 'Round', loopCount: 8, position: 0 }],
          steps: [toGroupStep('Work', takenId)],
        };
        await repository.createTask(newTask);
        await repository.createTask(newTask);
        return repository.findTasks(userId);
      },
    });

    expect(first?.groups[0]?.id).toBe(takenId);
    expect(second?.groups).toMatchObject([{ name: 'Round', loopCount: 8, position: 0 }]);
    expect(second?.groups[0]?.id).not.toBe(takenId);
    expect(second?.steps[0]?.groupId).toBe(second?.groups[0]?.id);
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
          categoryId: null,
          tagIds: [],
          due: null,
          repeat: null,
          groups: [{ id: otherId, name: 'Round', loopCount: 8, position: 0 }],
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
            completionCount: 0,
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

  it('reads back an empty group in its place and the finished loops of a started step', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();
    const groups = [
      { id: startedId, name: 'Round', loopCount: 8, position: 0 },
      { id: emptyId, name: 'Later', loopCount: 1, position: 1 },
    ];

    const found = await database.runAsUser({
      userId,
      run: async transaction => {
        const repository = createTaskRepository(transaction);
        const { task } = await repository.createTask({
          userId,
          title: 'Tabata',
          status: 'ready',
          priority: 'none',
          categoryId: null,
          tagIds: [],
          due: null,
          repeat: null,
          groups,
          steps: [
            {
              ...toGroupStep('Work', startedId),
              loopCount: 3,
              finishedRounds: 2,
              finishedLoops: 1,
            },
            toGroupStep('Set break', null),
          ],
        });
        return repository.getTask({ id: task.id }, userId);
      },
    });

    expect(found.groups).toEqual(groups);
    expect(found.steps.map(step => [step.finishedRounds, step.finishedLoops])).toEqual([
      [2, 1],
      [0, 0],
    ]);
  });
});
