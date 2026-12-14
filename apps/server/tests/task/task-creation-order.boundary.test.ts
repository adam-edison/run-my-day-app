import { describe, expect, it } from 'vitest';

import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { TestTaskRepository } from '../_repositories/test-task.repository';

describe('task creation order with PostgreSQL', () => {
  it('reads back two tasks saved with the same creation time in their saved order', async () => {
    const userId = await createTestUser();
    const tasks = new TestTaskRepository({ databaseClient: createAppDatabaseClient() });
    await tasks.createTasksAtTheSameTime({
      userId,
      createdAt: new Date('2026-06-01T09:00:00Z'),
      tasks: [
        { id: 'ffffffff-ffff-4fff-bfff-ffffffffffff', title: 'Water plants' },
        { id: '00000000-0000-4000-8000-000000000000', title: 'Call the dentist' },
      ],
    });

    const saved = await tasks.findTasks(userId);

    expect(saved.map(({ id, title, createdAt }) => ({ id, title, createdAt }))).toEqual([
      {
        id: 'ffffffff-ffff-4fff-bfff-ffffffffffff',
        title: 'Water plants',
        createdAt: '2026-06-01T09:00:00.000Z',
      },
      {
        id: '00000000-0000-4000-8000-000000000000',
        title: 'Call the dentist',
        createdAt: '2026-06-01T09:00:00.000Z',
      },
    ]);
  });
});
