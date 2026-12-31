import type { Task } from '@run-my-day/core/task';
import { eq, sql } from 'drizzle-orm';

import type { DatabaseClientInterface } from '../../src/database/database.domain';
import { createTaskRepository } from './create-task-repository';
import { task } from '../../src/task/task.schema';
import type { ReadDuringDelete, TasksAtTheSameTime } from './test-task.domain';
import { runAfterFirstQuery } from '../_fixtures/database/query-hook';

export class TestTaskRepository {
  private readonly databaseClient: DatabaseClientInterface;

  constructor({ databaseClient }: { databaseClient: DatabaseClientInterface }) {
    this.databaseClient = databaseClient;
  }

  async createTaskWithDueTimeOnly(userId: string): Promise<void> {
    const values = {
      userId,
      title: 'Submit form',
      status: 'ready' as const,
      priority: 'none' as const,
      dueTime: '17:00',
    };
    await this.databaseClient.runAsUser({
      userId,
      run: transaction => transaction.insert(task).values(values),
    });
  }

  async createTaskWithTimeZoneOnly(userId: string): Promise<void> {
    const values = {
      userId,
      title: 'Submit form',
      status: 'ready' as const,
      priority: 'none' as const,
      dueDate: '2026-12-18',
      dueTimeZone: 'Asia/Tokyo',
    };
    await this.databaseClient.runAsUser({
      userId,
      run: transaction => transaction.insert(task).values(values),
    });
  }

  async createTaskWithRepeatOnly(userId: string): Promise<void> {
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'weekly' as const, interval: 1, days: ['monday' as const] },
      ends: { type: 'never' as const },
    };
    const values = {
      userId,
      title: 'Water plants',
      status: 'ready' as const,
      priority: 'none' as const,
      repeat,
    };
    await this.databaseClient.runAsUser({
      userId,
      run: transaction => transaction.insert(task).values(values),
    });
  }

  async createTaskWithStoredRepeat(userId: string, repeat: unknown): Promise<string> {
    const values = {
      userId,
      title: 'Water plants',
      status: 'ready' as const,
      priority: 'none' as const,
      dueDate: '2026-06-01',
      repeat: sql`${JSON.stringify(repeat)}::jsonb`,
    };
    const rows = await this.databaseClient.runAsUser({
      userId,
      run: transaction => transaction.insert(task).values(values).returning({ id: task.id }),
    });
    return rows[0]?.id ?? '';
  }

  async createTasksAtTheSameTime({ userId, createdAt, tasks }: TasksAtTheSameTime): Promise<void> {
    await this.databaseClient.runAsUser({
      userId,
      run: async transaction => {
        for (const { id, title } of tasks) {
          await transaction.insert(task).values({
            id,
            userId,
            title,
            status: 'ready',
            priority: 'none',
            createdAt,
          });
        }
      },
    });
  }

  findTasks(userId: string): Promise<Task[]> {
    return this.databaseClient.runAsUser({
      userId,
      run: transaction => createTaskRepository(transaction).findTasks(userId),
    });
  }

  async createTaskWithOneStep(userId: string, title: string): Promise<Task> {
    const steps = [
      {
        title,
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];
    const newTask = {
      title,
      status: 'ready' as const,
      priority: 'none' as const,
      categoryId: null,
      tagIds: [],
      due: null,
      repeat: null,
      groups: [],
      steps,
      userId,
    };
    const { task } = await this.databaseClient.runAsUser({
      userId,
      run: transaction => createTaskRepository(transaction).createTask(newTask),
    });
    return task;
  }

  deleteTask(userId: string, id: string): Promise<void> {
    return this.databaseClient.runAsUser({
      userId,
      run: async transaction => {
        await transaction.delete(task).where(eq(task.id, id));
      },
    });
  }

  findTasksWithADeleteAfterTheFirstQuery({ userId, deletedId }: ReadDuringDelete): Promise<Task[]> {
    return this.databaseClient.runAsUser({
      userId,
      run: transaction => {
        const hook = () => this.deleteTask(userId, deletedId);
        const hookedTransaction = runAfterFirstQuery(transaction, hook);
        return createTaskRepository(hookedTransaction).findTasks(userId);
      },
    });
  }

  readTask(userId: string, id: string): Promise<Task> {
    return this.databaseClient.runAsUser({
      userId,
      run: transaction => createTaskRepository(transaction).getTask({ id }, userId),
    });
  }
}
