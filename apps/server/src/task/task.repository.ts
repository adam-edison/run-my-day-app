import {
  optionalRepeatSchema,
  type Step,
  type StepUpdate,
  type Task,
  type TaskIdRequest,
} from '@run-my-day/core/task';
import { and, eq, inArray } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type {
  NewTask,
  TaskRepositoryInput,
  TaskRepositoryInterface,
  TaskUpdate,
} from './task.domain';
import { TaskNotFoundError } from './task.error';
import { step } from './step.schema';
import { task } from './task.schema';

const taskColumns = {
  id: task.id,
  title: task.title,
  status: task.status,
  priority: task.priority,
  createdAt: task.createdAt,
  dueDate: task.dueDate,
  dueTime: task.dueTime,
  isDueOptional: task.isDueOptional,
  repeat: task.repeat,
};

const stepColumns = {
  id: step.id,
  taskId: step.taskId,
  position: step.position,
  title: step.title,
  estimateSeconds: step.estimateSeconds,
  status: step.status,
  timeSpentSeconds: step.timeSpentSeconds,
};

export class TaskRepository implements TaskRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: TaskRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async createTask({ title, status, priority, steps, userId }: NewTask): Promise<Task> {
    const [row] = await this.transaction
      .insert(task)
      .values({ title, status, priority, userId })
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
      .orderBy(task.createdAt, task.sequence);
    const taskIds = rows.map(row => row.id);
    const stepsByTask = await this.findStepsByTask(taskIds, userId);

    return rows.map(row => this.toTask(row, stepsByTask.get(row.id) ?? []));
  }

  async findTasksByIds(ids: string[], userId: string): Promise<Task[]> {
    const matchesTasks = ownedTasks(ids, userId);
    const rows = await this.transaction.select(taskColumns).from(task).where(matchesTasks);
    const stepsByTask = await this.findStepsByTask(ids, userId);
    return rows.map(row => this.toTask(row, stepsByTask.get(row.id) ?? []));
  }

  async getTask({ id }: TaskIdRequest, userId: string): Promise<Task> {
    const matchesTask = ownedTask(id, userId);
    const rows = await this.transaction.select(taskColumns).from(task).where(matchesTask);
    return this.toFoundTask(rows, userId);
  }

  async lockTask({ id }: TaskIdRequest, userId: string): Promise<Task> {
    const matchesTask = ownedTask(id, userId);
    const rows = await this.transaction
      .select(taskColumns)
      .from(task)
      .where(matchesTask)
      .for('update');
    return this.toFoundTask(rows, userId);
  }

  async updateTask(
    { id, title, status, priority, steps, due, repeat }: TaskUpdate,
    userId: string
  ): Promise<Task> {
    const matchesTask = ownedTask(id, userId);
    const [row] = await this.transaction
      .update(task)
      .set({
        title,
        status,
        priority,
        dueDate: due?.date ?? null,
        dueTime: due?.time ?? null,
        isDueOptional: due?.isOptional ?? false,
        repeat,
      })
      .where(matchesTask)
      .returning(taskColumns);

    if (row === undefined) {
      throw new TaskNotFoundError();
    }

    const belongsToTask = ownedSteps([id], userId);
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

  private async insertSteps(taskId: string, steps: StepUpdate[], userId: string): Promise<Step[]> {
    const rows = steps.map((stepUpdate, position) => ({ ...stepUpdate, taskId, position, userId }));
    const keptRows = await this.insertFreeSteps(rows);
    const keptPositions = keptRows.map(row => row.position);
    const takenRows = rows.filter(row => !keptPositions.includes(row.position));
    const rowsWithNewIds = takenRows.map(row => ({ ...row, id: undefined }));
    const newRows = takenRows.length === 0 ? [] : await this.insertFreeSteps(rowsWithNewIds);
    const savedRows = [...keptRows, ...newRows];
    const orderedRows = savedRows.sort((first, second) => first.position - second.position);
    return orderedRows.map(this.toStep);
  }

  private insertFreeSteps(rows: (typeof step.$inferInsert)[]) {
    const insert = this.transaction.insert(step).values(rows);
    return insert.onConflictDoNothing({ target: step.id }).returning(stepColumns);
  }

  private async findStepsByTask(taskIds: string[], userId: string): Promise<Map<string, Step[]>> {
    const stepsByTask = new Map<string, Step[]>();

    if (taskIds.length === 0) {
      return stepsByTask;
    }

    const belongsToTasks = ownedSteps(taskIds, userId);
    const rows = await this.transaction
      .select(stepColumns)
      .from(step)
      .where(belongsToTasks)
      .orderBy(step.position);

    for (const row of rows) {
      const steps = stepsByTask.get(row.taskId) ?? [];
      stepsByTask.set(row.taskId, [...steps, this.toStep(row)]);
    }

    return stepsByTask;
  }

  private toStep({
    id,
    title,
    estimateSeconds,
    status,
    timeSpentSeconds,
  }: Pick<typeof step.$inferSelect, keyof typeof stepColumns>): Step {
    return { id, title, estimateSeconds, status, timeSpentSeconds };
  }

  private async toFoundTask(
    rows: Pick<typeof task.$inferSelect, keyof typeof taskColumns>[],
    userId: string
  ): Promise<Task> {
    const [row] = rows;

    if (row === undefined) {
      throw new TaskNotFoundError();
    }

    const stepsByTask = await this.findStepsByTask([row.id], userId);
    return this.toTask(row, stepsByTask.get(row.id) ?? []);
  }

  private toTask(
    row: Pick<typeof task.$inferSelect, keyof typeof taskColumns>,
    steps: Step[]
  ): Task {
    const { createdAt, dueDate, dueTime, isDueOptional, repeat, ...fields } = row;
    const time = dueTime?.slice(0, 5) ?? null;
    const due = dueDate === null ? null : { date: dueDate, time, isOptional: isDueOptional };
    const savedRepeat = optionalRepeatSchema.parse(repeat);
    return { ...fields, createdAt: createdAt.toISOString(), steps, due, repeat: savedRepeat };
  }
}

function ownedTask(id: string, userId: string) {
  const matchesId = eq(task.id, id);
  const ownedByUser = eq(task.userId, userId);
  return and(matchesId, ownedByUser);
}

function ownedTasks(ids: string[], userId: string) {
  const matchesIds = inArray(task.id, ids);
  const ownedByUser = eq(task.userId, userId);
  return and(matchesIds, ownedByUser);
}

function ownedSteps(taskIds: string[], userId: string) {
  const belongsToTasks = inArray(step.taskId, taskIds);
  const ownedByUser = eq(step.userId, userId);
  return and(belongsToTasks, ownedByUser);
}
