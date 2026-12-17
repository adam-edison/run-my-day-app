import { describe, expect, it } from 'vitest';

import { createAppDatabaseClient } from '../_fixtures/database/test-database';
import { createTestUser } from '../_fixtures/database/test-users';
import { toNewTask } from '../_fixtures/task/new-task';
import { TaskRepository } from '../../src/task/task.repository';
import { TaskReviewRepository } from '../../src/task/task-review.repository';

describe('inbox review with PostgreSQL', () => {
  it('stores a snooze time and keeps it when the task is read again', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();

    const found = await database.runAsUser({
      userId,
      run: async transaction => {
        const repository = new TaskRepository({ databaseTransaction: transaction });
        const reviews = new TaskReviewRepository({ databaseTransaction: transaction });
        const { task } = await repository.createTask(toNewTask(userId, 'Renew passport', 'inbox'));
        await reviews.saveReview(
          {
            id: task.id,
            status: 'inbox',
            snoozedUntil: '2026-12-17T14:00:00.000Z',
            duplicateOfTaskId: null,
          },
          userId
        );
        return repository.findTasks(userId);
      },
    });

    expect(found.map(task => [task.title, task.status, task.snoozedUntil])).toEqual([
      ['Renew passport', 'inbox', '2026-12-17T14:00:00.000Z'],
    ]);
  });

  it('links a duplicate to the existing task and drops the link when the existing task is deleted', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();

    const [linked, afterDelete] = await database.runAsUser({
      userId,
      run: async transaction => {
        const repository = new TaskRepository({ databaseTransaction: transaction });
        const reviews = new TaskReviewRepository({ databaseTransaction: transaction });
        const existing = await repository.createTask(
          toNewTask(userId, 'Call the dentist', 'ready')
        );
        const duplicate = await repository.createTask(
          toNewTask(userId, 'Phone the dentist', 'inbox')
        );
        await reviews.saveReview(
          {
            id: duplicate.task.id,
            status: 'canceled',
            snoozedUntil: null,
            duplicateOfTaskId: existing.task.id,
          },
          userId
        );
        const reviewed = await repository.getTask({ id: duplicate.task.id }, userId);
        await repository.deleteTask({ id: existing.task.id }, userId);
        const reread = await repository.getTask({ id: duplicate.task.id }, userId);
        return [reviewed, reread];
      },
    });

    expect(linked.duplicateOf?.title).toBe('Call the dentist');
    expect(afterDelete.status).toBe('canceled');
    expect(afterDelete.duplicateOf).toBeUndefined();
  });

  it('drops the snooze time when an edit moves the task out of the Inbox', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();

    const edited = await database.runAsUser({
      userId,
      run: async transaction => {
        const repository = new TaskRepository({ databaseTransaction: transaction });
        const reviews = new TaskReviewRepository({ databaseTransaction: transaction });
        const { task } = await repository.createTask(toNewTask(userId, 'Renew passport', 'inbox'));
        await reviews.saveReview(
          {
            id: task.id,
            status: 'inbox',
            snoozedUntil: '2026-12-17T14:00:00.000Z',
            duplicateOfTaskId: null,
          },
          userId
        );
        return repository.updateTask({ ...task, status: 'ready' }, userId);
      },
    });

    expect(edited.status).toBe('ready');
    expect(edited.snoozedUntil).toBeUndefined();
  });

  it('refuses a snooze time on a task that is not in the Inbox', async () => {
    const userId = await createTestUser();
    const database = createAppDatabaseClient();

    await expect(
      database.runAsUser({
        userId,
        run: async transaction => {
          const repository = new TaskRepository({ databaseTransaction: transaction });
          const reviews = new TaskReviewRepository({ databaseTransaction: transaction });
          const { task } = await repository.createTask(toNewTask(userId, 'Prep slides', 'ready'));
          return reviews.saveReview(
            {
              id: task.id,
              status: 'ready',
              snoozedUntil: '2026-12-17T14:00:00.000Z',
              duplicateOfTaskId: null,
            },
            userId
          );
        },
      })
    ).rejects.toMatchObject({
      cause: { code: '23514', constraint: 'task_snooze_is_for_an_inbox_task' },
    });
  });
});
