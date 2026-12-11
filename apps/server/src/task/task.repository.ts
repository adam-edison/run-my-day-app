import type {
  Step,
  StepRequest,
  Task,
  TaskIdRequest,
  UpdateTaskRequest,
} from '@run-my-day/core/task';
import { and, eq, inArray } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type { NewTask, TaskRepositoryInput, TaskRepositoryInterface, TaskRow } from './task.domain';
import { TaskNotFoundError } from './task.error';
import { step } from './step.schema';
import { task } from './task.schema';

const taskColumns = { id: task.id, title: task.title, createdAt: task.createdAt };

const stepColumns = {
  id: step.id,
  taskId: step.taskId,
  title: step.title,
  estimateSeconds: step.estimateSeconds,
};

export class TaskRepository implements TaskRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: TaskRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async createTask({ title, steps, userId }: NewTask): Promise<Task> {
    const [row] = await this.transaction
      .insert(task)
      .values({ title, userId })
      .returning(taskColumns);

    if (row === undefined) {
      throw new Error('PostgreSQL returned no task after inserting it');
    }

    const savedSteps = await this.insertSteps(row.id, steps, userId);
    return this.toTask(row, savedSteps);
  }

  async findTasks(userId: string): Promise<Task[]> {
    const ownedByUser = eq(task.userId, userId);

    const rows = await this.transaction
      .select(taskColumns)
      .from(task)
      .where(ownedByUser)
      .orderBy(task.createdAt, task.id);
    const taskIds = rows.map(row => row.id);
    const stepsByTask = await this.findStepsByTask(taskIds);

    return rows.map(row => this.toTask(row, stepsByTask.get(row.id) ?? []));
  }

  async getTask({ id }: TaskIdRequest, userId: string): Promise<Task> {
    const matchesTask = ownedTask(id, userId);
    const [row] = await this.transaction.select(taskColumns).from(task).where(matchesTask);

    if (row === undefined) {
      throw new TaskNotFoundError();
    }

    const stepsByTask = await this.findStepsByTask([row.id]);
    return this.toTask(row, stepsByTask.get(row.id) ?? []);
  }

  async updateTask({ id, title, steps }: UpdateTaskRequest, userId: string): Promise<Task> {
    const matchesTask = ownedTask(id, userId);
    const [row] = await this.transaction
      .update(task)
      .set({ title })
      .where(matchesTask)
      .returning(taskColumns);

    if (row === undefined) {
      throw new TaskNotFoundError();
    }

    const belongsToTask = eq(step.taskId, id);
    await this.transaction.delete(step).where(belongsToTask);
    const savedSteps = await this.insertSteps(id, steps, userId);
    return this.toTask(row, savedSteps);
  }

  async deleteTask({ id }: TaskIdRequest, userId: string): Promise<void> {
    const matchesTask = ownedTask(id, userId);
    const [row] = await this.transaction.delete(task).where(matchesTask).returning({ id: task.id });

    if (row === undefined) {
      throw new TaskNotFoundError();
    }
  }

  private async insertSteps(taskId: string, steps: StepRequest[], userId: string): Promise<Step[]> {
    const rows = steps.map((stepRequest, position) => ({
      ...stepRequest,
      taskId,
      position,
      userId,
    }));

    const savedRows = await this.transaction.insert(step).values(rows).returning({
      id: step.id,
      position: step.position,
      title: step.title,
      estimateSeconds: step.estimateSeconds,
    });
    const orderedRows = [...savedRows].sort((first, second) => first.position - second.position);

    return orderedRows.map(({ id, title, estimateSeconds }) => ({ id, title, estimateSeconds }));
  }

  private async findStepsByTask(taskIds: string[]): Promise<Map<string, Step[]>> {
    const stepsByTask = new Map<string, Step[]>();

    if (taskIds.length === 0) {
      return stepsByTask;
    }

    const belongsToTasks = inArray(step.taskId, taskIds);
    const rows = await this.transaction
      .select(stepColumns)
      .from(step)
      .where(belongsToTasks)
      .orderBy(step.position);

    for (const { taskId, ...savedStep } of rows) {
      const steps = stepsByTask.get(taskId) ?? [];
      stepsByTask.set(taskId, [...steps, savedStep]);
    }

    return stepsByTask;
  }

  private toTask({ id, title, createdAt }: TaskRow, steps: Step[]): Task {
    return { id, title, createdAt: createdAt.toISOString(), steps };
  }
}

function ownedTask(id: string, userId: string) {
  const matchesId = eq(task.id, id);
  const ownedByUser = eq(task.userId, userId);
  return and(matchesId, ownedByUser);
}
