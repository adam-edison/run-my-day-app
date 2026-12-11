import type { Task, TaskIdRequest, UpdateTaskRequest } from '@run-my-day/core/task';
import { and, eq } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type { NewTask, TaskRepositoryInput, TaskRepositoryInterface } from './task.domain';
import { TaskNotFoundError } from './task.error';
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

  async getTask({ id }: TaskIdRequest, userId: string): Promise<Task> {
    const matchesTask = ownedTask(id, userId);
    const [row] = await this.transaction.select(taskColumns).from(task).where(matchesTask);

    if (row === undefined) {
      throw new TaskNotFoundError();
    }

    return this.toTask(row);
  }

  async updateTask({ id, title }: UpdateTaskRequest, userId: string): Promise<Task> {
    const matchesTask = ownedTask(id, userId);
    const [row] = await this.transaction
      .update(task)
      .set({ title })
      .where(matchesTask)
      .returning(taskColumns);

    if (row === undefined) {
      throw new TaskNotFoundError();
    }

    return this.toTask(row);
  }

  async deleteTask({ id }: TaskIdRequest, userId: string): Promise<void> {
    const matchesTask = ownedTask(id, userId);
    const [row] = await this.transaction.delete(task).where(matchesTask).returning({ id: task.id });

    if (row === undefined) {
      throw new TaskNotFoundError();
    }
  }

  private toTask({
    id,
    title,
    createdAt,
  }: Pick<typeof task.$inferSelect, keyof typeof taskColumns>): Task {
    return { id, title, createdAt: createdAt.toISOString() };
  }
}

function ownedTask(id: string, userId: string) {
  const matchesId = eq(task.id, id);
  const ownedByUser = eq(task.userId, userId);
  return and(matchesId, ownedByUser);
}
