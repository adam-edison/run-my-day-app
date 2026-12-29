import {
  type ManualOrderRequest,
  type RenameTaskViewRequest,
  type TaskView,
  type TaskViewIdRequest,
  toOrderWithJoinedTasks,
  type UpdateTaskViewRequest,
} from '@run-my-day/core/task-view';
import { and, eq } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type {
  NewTaskView,
  TaskViewChange,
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
  manualOrder: taskView.manualOrder,
  limit: taskView.limit,
};

type TaskViewRow = Pick<typeof taskView.$inferSelect, keyof typeof taskViewColumns>;

export class TaskViewRepository implements TaskViewRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: TaskViewRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async createTaskView({ operationId, ...values }: NewTaskView): Promise<TaskView> {
    const [row] = await this.transaction
      .insert(taskView)
      .values({ id: operationId, ...values })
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

  updateTaskView(
    { id, filter, sorts, limit }: UpdateTaskViewRequest,
    userId: string
  ): Promise<TaskView> {
    return this.changeTaskView(id, { filter, sorts, limit }, userId);
  }

  renameTaskView({ id, name }: RenameTaskViewRequest, userId: string): Promise<TaskView> {
    return this.changeTaskView(id, { name }, userId);
  }

  saveManualOrder({ id, taskIds }: ManualOrderRequest, userId: string): Promise<TaskView> {
    return this.changeTaskView(id, { manualOrder: taskIds }, userId);
  }

  async addToManualOrder({ id, taskIds }: ManualOrderRequest, userId: string): Promise<TaskView> {
    const matchesTaskView = ownedTaskView(id, userId);
    const [row] = await this.transaction
      .select({ manualOrder: taskView.manualOrder })
      .from(taskView)
      .where(matchesTaskView)
      .for('update');
    const manualOrder = toOrderWithJoinedTasks(row?.manualOrder ?? [], taskIds);
    return this.changeTaskView(id, { manualOrder }, userId);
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

  private async changeTaskView(
    id: string,
    change: TaskViewChange,
    userId: string
  ): Promise<TaskView> {
    const matchesTaskView = ownedTaskView(id, userId);
    const [row] = await this.transaction
      .update(taskView)
      .set(change)
      .where(matchesTaskView)
      .returning(taskViewColumns);

    if (row === undefined) {
      throw new TaskViewNotFoundError();
    }

    return toTaskView(row);
  }
}

function toTaskView({ createdAt, ...fields }: TaskViewRow): TaskView {
  return { ...fields, createdAt: createdAt.toISOString() };
}

function ownedTaskView(id: string, userId: string) {
  const matchesId = eq(taskView.id, id);
  const ownedByUser = eq(taskView.userId, userId);
  return and(matchesId, ownedByUser);
}
