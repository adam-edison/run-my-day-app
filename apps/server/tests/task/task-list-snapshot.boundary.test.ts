import { describe, expect, it } from 'vitest';

import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { TestTaskRepository } from '../_repositories/test-task.repository';

describe('task list snapshot with PostgreSQL', () => {
  it('reads every task with its steps when another transaction deletes a task during the read', async () => {
    const userId = await createTestUser();
    const tasks = new TestTaskRepository({ databaseClient: createAppDatabaseClient() });
    await tasks.createTaskWithOneStep(userId, 'Water plants');
    const vitamins = await tasks.createTaskWithOneStep(userId, 'Take vitamins');

    const listed = await tasks.findTasksWithADeleteAfterTheFirstQuery({
      userId,
      deletedId: vitamins.id,
    });
    const afterDelete = await tasks.findTasks(userId);

    expect(listed.map(({ title, steps }) => ({ title, steps: steps.map(s => s.title) }))).toEqual([
      { title: 'Water plants', steps: ['Water plants'] },
      { title: 'Take vitamins', steps: ['Take vitamins'] },
    ]);
    expect(afterDelete.map(({ title }) => title)).toEqual(['Water plants']);
  });
});
