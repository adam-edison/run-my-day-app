import type { Task } from '@run-my-day/core/task';
import { eq } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type { NewTask, TaskRepositoryInput, TaskRepositoryInterface } from './task.domain';
import { task } from './task.schema';

const taskColumns = { id: task.id, title: task.title, createdAt: task.createdAt };

export class TaskRepository implements TaskRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: TaskRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async createTask({ title, userId }: NewTask): Promise<Task> {
    const [row] = await this.transaction
      .insert(task)
      .values({ title, userId })
      .returning(taskColumns);

    if (row === undefined) {
      throw new Error('PostgreSQL returned no task after inserting it');
    }

    return this.toTask(row);
  }

  async findTasks(userId: string): Promise<Task[]> {
    const ownedByUser = eq(task.userId, userId);

    const rows = await this.transaction
      .select(taskColumns)
      .from(task)
      .where(ownedByUser)
      .orderBy(task.createdAt, task.id);

    return rows.map(this.toTask);
  }

  private toTask({
    id,
    title,
    createdAt,
  }: Pick<typeof task.$inferSelect, keyof typeof taskColumns>): Task {
    return { id, title, createdAt: createdAt.toISOString() };
  }
}
