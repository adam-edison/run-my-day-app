import { describe, expect, it } from 'vitest';

import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { createTaskRepository } from '../_repositories/create-task-repository';

describe('task notes with PostgreSQL', () => {
  it('stores Markdown notes with their line breaks and reads them back', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();
    const notes = '## Parts\n\n- Washer\n\n<details>\n<summary>Old</summary>\nWX-12\n</details>';

    const saved = await database.runAsUser({
      userId,
      run: async transaction => {
        const tasks = createTaskRepository(transaction);
        const { task } = await tasks.createTask({
          userId,
          due: null,
          repeat: null,
          title: 'Fix sink',
          status: 'ready',
          priority: 'none',
          categoryId: null,
          tagIds: [],
          groups: [],
          steps: [
            {
              title: 'Fix sink',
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
        });
        await tasks.updateTask({ ...task, notes }, userId);
        return tasks.getTask({ id: task.id }, userId);
      },
    });

    expect(saved.notes).toBe(
      '## Parts\n\n- Washer\n\n<details>\n<summary>Old</summary>\nWX-12\n</details>'
    );
  });
});
