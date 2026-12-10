import { randomUUID } from 'node:crypto';

import { taskListSchema, taskSchema, type Task } from '@run-my-day/core/task';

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
    const insertedTasks = await this.transaction
      .insert(task)
      .values({ id: randomUUID(), title, userId })
      .returning(taskColumns);
    const [insertedTask] = insertedTasks;
    if (insertedTask === undefined) {
      throw new Error('PostgreSQL returned no task after inserting it');
    }
    return taskSchema.parse({ ...insertedTask, createdAt: insertedTask.createdAt.toISOString() });
  }

  async findTasks(): Promise<Task[]> {
    const savedTasks = await this.transaction
      .select(taskColumns)
      .from(task)
      .orderBy(task.createdAt, task.id);
    return taskListSchema.parse(
      savedTasks.map(savedTask => ({ ...savedTask, createdAt: savedTask.createdAt.toISOString() }))
    );
  }
}
