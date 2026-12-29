import { describe, expect, it } from 'vitest';

import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { createTaskRepository } from '../_repositories/create-task-repository';

describe('a step that runs in the background with PostgreSQL', () => {
  it('saves the setting of Wash, and turns it off for a step that does not name it', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();
    const step = {
      estimateSeconds: 300,
      loopCount: 1,
      waitForDone: false,
      groupId: null,
      status: 'ready' as const,
      timeSpentSeconds: null,
      finishedRounds: 0,
      finishedLoops: 0,
    };

    const tasks = await database.runAsUser({
      userId,
      run: async transaction => {
        const repository = createTaskRepository(transaction);
        await repository.createTask({
          userId,
          title: 'Laundry',
          status: 'ready',
          priority: 'none',
          categoryId: null,
          tagIds: [],
          due: null,
          repeat: null,
          groups: [],
          steps: [
            { ...step, title: 'Load washer' },
            { ...step, title: 'Wash', runsInBackground: true },
          ],
        });
        return repository.findTasks(userId);
      },
    });

    expect(tasks[0]?.steps.map(saved => [saved.title, saved.runsInBackground])).toEqual([
      ['Load washer', false],
      ['Wash', true],
    ]);
  });
});
