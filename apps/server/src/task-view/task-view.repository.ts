import {
  emptyTaskViewFilter,
  type RenameTaskViewRequest,
  type TaskView,
  type TaskViewIdRequest,
  type UpdateTaskViewRequest,
} from '@run-my-day/core/task-view';
import { and, eq } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type {
  NewTaskView,
  TaskViewRepositoryInput,
  TaskViewRepositoryInterface,
} from './task-view.domain';
import { TaskViewNotFoundError } from './task-view.error';
import { taskView } from './task-view.schema';

const taskViewColumns = {
  id: taskView.id,
  createdAt: taskView.createdAt,
  name: taskView.name,
  filter: taskView.filter,
  sorts: taskView.sorts,
};

type TaskViewRow = Pick<typeof taskView.$inferSelect, keyof typeof taskViewColumns>;

export class TaskViewRepository implements TaskViewRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: TaskViewRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async createTaskView({ name, userId }: NewTaskView): Promise<TaskView> {
    const [row] = await this.transaction
      .insert(taskView)
      .values({ name, userId, filter: emptyTaskViewFilter, sorts: [] })
      .returning(taskViewColumns);

    if (row === undefined) {
      throw new Error('PostgreSQL returned no task view after inserting it');
    }

    return toTaskView(row);
  }

  async findTaskViews(userId: string): Promise<TaskView[]> {
    const ownedByUser = eq(taskView.userId, userId);
    const rows = await this.transaction
      .select(taskViewColumns)
      .from(taskView)
      .where(ownedByUser)
      .orderBy(taskView.createdAt, taskView.sequence);
    return rows.map(toTaskView);
  }

  async getTaskView({ id }: TaskViewIdRequest, userId: string): Promise<TaskView> {
    const matchesTaskView = ownedTaskView(id, userId);
    const [row] = await this.transaction
      .select(taskViewColumns)
      .from(taskView)
      .where(matchesTaskView);

    if (row === undefined) {
      throw new TaskViewNotFoundError();
    }

    return toTaskView(row);
  }

  async updateTaskView(
    { id, filter, sorts }: UpdateTaskViewRequest,
    userId: string
  ): Promise<TaskView> {
    const matchesTaskView = ownedTaskView(id, userId);
    const [row] = await this.transaction
      .update(taskView)
      .set({ filter, sorts })
      .where(matchesTaskView)
      .returning(taskViewColumns);

    if (row === undefined) {
      throw new TaskViewNotFoundError();
    }

    return toTaskView(row);
  }

  async renameTaskView({ id, name }: RenameTaskViewRequest, userId: string): Promise<TaskView> {
    const matchesTaskView = ownedTaskView(id, userId);
    const [row] = await this.transaction
      .update(taskView)
      .set({ name })
      .where(matchesTaskView)
      .returning(taskViewColumns);

    if (row === undefined) {
      throw new TaskViewNotFoundError();
    }

    return toTaskView(row);
  }

  async deleteTaskView({ id }: TaskViewIdRequest, userId: string): Promise<void> {
    const matchesTaskView = ownedTaskView(id, userId);
    const [row] = await this.transaction
      .delete(taskView)
      .where(matchesTaskView)
      .returning({ id: taskView.id });

    if (row === undefined) {
      throw new TaskViewNotFoundError();
    }
  }
}

function toTaskView({ id, createdAt, name, filter, sorts }: TaskViewRow): TaskView {
  return { id, createdAt: createdAt.toISOString(), name, filter, sorts };
}

function ownedTaskView(id: string, userId: string) {
  const matchesId = eq(taskView.id, id);
  const ownedByUser = eq(taskView.userId, userId);
  return and(matchesId, ownedByUser);
}
