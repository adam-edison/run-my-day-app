import { describe, expect, it } from 'vitest';

import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { toGroupStep } from '../_fixtures/task/group-step';
import { createTaskRepository } from '../_repositories/create-task-repository';

const newTask = {
  title: 'Push-up workout',
  status: 'ready' as const,
  priority: 'none' as const,
  categoryId: null,
  tagIds: [],
  due: null,
  repeat: null,
};

describe('a step group inside a step group with PostgreSQL', () => {
  it('saves both groups and the finished rounds of both, also when the inner group comes first', async () => {
    const setId = '5f6a7b8c-9d0e-4f1a-8b2c-6d7e8f9a0b1c';
    const repId = '6a7b8c9d-0e1f-4a2b-9c3d-7e8f9a0b1c2d';
    const userId = await createTestUser();
    const set = { id: setId, name: 'Set', loopCount: 3, position: 0 };
    const rep = { id: repId, name: 'Rep', loopCount: 10, position: 0, parentGroupId: setId };

    const found = await createAppDatabaseClient().runAsUser({
      userId,
      run: async transaction => {
        const repository = createTaskRepository(transaction);
        const { task } = await repository.createTask({
          ...newTask,
          userId,
          groups: [rep, set],
          steps: [
            { ...toGroupStep('Down', repId), finishedOuterRounds: 1, finishedRounds: 3 },
            toGroupStep('Rest', setId),
          ],
        });
        return repository.getTask({ id: task.id }, userId);
      },
    });

    expect(found.groups).toEqual([set, rep]);
    expect(found.steps[0]).toMatchObject({ finishedOuterRounds: 1, finishedRounds: 3 });
    expect(found.steps[1]).not.toHaveProperty('finishedOuterRounds');
  });

  it('keeps the inner group in the outer one when both get a new ID', async () => {
    const setId = '7b8c9d0e-1f2a-4b3c-8d4e-8f9a0b1c2d3e';
    const repId = '8c9d0e1f-2a3b-4c4d-9e5f-9a0b1c2d3e4f';
    const userId = await createTestUser();
    const copy = {
      ...newTask,
      userId,
      groups: [
        { id: setId, name: 'Set', loopCount: 3, position: 0 },
        { id: repId, name: 'Rep', loopCount: 10, position: 0, parentGroupId: setId },
      ],
      steps: [toGroupStep('Down', repId)],
    };

    const second = await createAppDatabaseClient().runAsUser({
      userId,
      run: async transaction => {
        const repository = createTaskRepository(transaction);
        await repository.createTask(copy);
        const { task } = await repository.createTask(copy);
        return repository.getTask({ id: task.id }, userId);
      },
    });

    const [set, rep] = second.groups;
    expect([set?.name, rep?.name]).toEqual(['Set', 'Rep']);
    expect(set?.id).not.toBe(setId);
    expect(rep?.id).not.toBe(repId);
    expect(rep?.parentGroupId).toBe(set?.id);
    expect(second.steps[0]?.groupId).toBe(rep?.id);
  });

  it('replaces both groups when a later save ungroups the outer one', async () => {
    const setId = '9d0e1f2a-3b4c-4d5e-8f6a-0b1c2d3e4f5a';
    const repId = '0e1f2a3b-4c5d-4e6f-9a7b-1c2d3e4f5a6b';
    const userId = await createTestUser();
    const rep = { id: repId, name: 'Rep', loopCount: 10, position: 0 };

    const found = await createAppDatabaseClient().runAsUser({
      userId,
      run: async transaction => {
        const repository = createTaskRepository(transaction);
        const { task } = await repository.createTask({
          ...newTask,
          userId,
          groups: [
            { id: setId, name: 'Set', loopCount: 3, position: 0 },
            { ...rep, parentGroupId: setId },
          ],
          steps: [toGroupStep('Down', repId)],
        });
        await repository.updateTask(
          {
            id: task.id,
            title: 'Push-up workout',
            status: 'ready',
            priority: 'none',
            notes: '',
            due: null,
            repeat: null,
            lastCompletedAt: null,
            completionCount: 0,
            groups: [rep],
            steps: [toGroupStep('Down', repId)],
          },
          userId
        );
        return repository.getTask({ id: task.id }, userId);
      },
    });

    expect(found.groups).toEqual([rep]);
  });
});
