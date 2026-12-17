import {
  optionalRepeatSchema,
  type Repeat,
  repeatSchema,
  type Step,
  type StepUpdate,
  type Task,
  type TaskIdRequest,
} from '@run-my-day/core/task';
import { and, eq, inArray, isNotNull, type SQL, sql } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type {
  NewTask,
  TaskRepositoryInput,
  TaskCreation,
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
  repeat: task.repeat,
};

const stepColumns = {
  id: step.id,
  taskId: step.taskId,
  position: step.position,
  title: step.title,
  estimateSeconds: step.estimateSeconds,
  loopCount: step.loopCount,
  status: step.status,
  timeSpentSeconds: step.timeSpentSeconds,
};

export class TaskRepository implements TaskRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: TaskRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async createTask({ steps, due, repeat, userId, ...fields }: NewTask): Promise<TaskCreation> {
    const [row] = await this.transaction
      .insert(task)
      .values({ ...fields, ...toDueColumns(due), repeat, userId })
      .onConflictDoNothing({ target: [task.userId, task.operationId] })
      .returning(taskColumns);

    if (row === undefined) {
      const firstTask = await this.findOperationTask(fields.operationId, userId);
      return { task: firstTask, isNew: false };
    }

    const savedSteps = await this.insertSteps(row.id, steps, userId);
    return { task: this.toTask(row, savedSteps), isNew: true };
  }

  findTasks(userId: string): Promise<Task[]> {
    const ownedByUser = eq(task.userId, userId);
    return this.findTasksWithSteps(ownedByUser, userId);
  }

  findTasksByIds(ids: string[], userId: string): Promise<Task[]> {
    const matchesTasks = ownedTasks(ids, userId);
    return this.findTasksWithSteps(matchesTasks, userId);
  }

  async getTask({ id }: TaskIdRequest, userId: string): Promise<Task> {
    const matchesTask = ownedTask(id, userId);
    const [found] = await this.findTasksWithSteps(matchesTask, userId);

    if (found === undefined) {
      throw new TaskNotFoundError();
    }

    return found;
  }

  async lockTask({ id }: TaskIdRequest, userId: string): Promise<Task> {
    const matchesTask = ownedTask(id, userId);
    await this.transaction.select({ id: task.id }).from(task).where(matchesTask).for('update');
    return this.getTask({ id }, userId);
  }

  async findRemovedRepeats({ id }: TaskIdRequest, userId: string): Promise<Repeat[]> {
    const matchesTask = ownedTask(id, userId);
    const hasRemovedRepeat = isNotNull(task.removedRepeat);
    const isRemoved = and(matchesTask, hasRemovedRepeat);
    const columns = { removedRepeat: task.removedRepeat };
    const rows = await this.transaction.select(columns).from(task).where(isRemoved);
    return rows.map(row => repeatSchema.parse(row.removedRepeat));
  }

  async updateTask(
    { id, title, status, priority, steps, due, repeat, removedRepeat }: TaskUpdate,
    userId: string
  ): Promise<Task> {
    const matchesTask = ownedTask(id, userId);
    const [row] = await this.transaction
      .update(task)
      .set({ title, status, priority, ...toDueColumns(due), repeat, removedRepeat })
      .where(matchesTask)
      .returning(taskColumns);

    if (row === undefined) {
      throw new TaskNotFoundError();
    }

    const belongsToTask = ownedStepsOf(id, userId);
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

  private async findOperationTask(operationId: string | undefined, userId: string): Promise<Task> {
    const matchesOperation = ownedOperation(operationId, userId);
    const [found] = await this.findTasksWithSteps(matchesOperation, userId);

    if (found === undefined) {
      throw new Error('PostgreSQL found no task with the operation ID that blocked the insert');
    }

    return found;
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

  private async findTasksWithSteps(matchesTasks: SQL | undefined, userId: string): Promise<Task[]> {
    const stepOfTask = ownedStepsOf(task.id, userId);
    const rows = await this.transaction
      .select({ task: taskColumns, step: stepColumns })
      .from(task)
      .leftJoin(step, stepOfTask)
      .where(matchesTasks)
      .orderBy(task.createdAt, task.sequence, step.position);
    const found = new Map<string, { row: (typeof rows)[number]['task']; steps: Step[] }>();

    for (const { task: taskRow, step: stepRow } of rows) {
      const entry = found.get(taskRow.id) ?? { row: taskRow, steps: [] };
      found.set(taskRow.id, entry);

      if (stepRow !== null) {
        const savedStep = this.toStep(stepRow);
        entry.steps.push(savedStep);
      }
    }

    const entries = [...found.values()];
    return entries.map(({ row, steps }) => this.toTask(row, steps));
  }

  private toStep(row: Pick<typeof step.$inferSelect, keyof typeof stepColumns>): Step {
    const { id, title, estimateSeconds, loopCount, status, timeSpentSeconds } = row;
    return { id, title, estimateSeconds, loopCount, status, timeSpentSeconds };
  }

  private toTask(
    {
      createdAt,
      dueDate,
      dueTime,
      repeat,
      ...fields
    }: Pick<typeof task.$inferSelect, keyof typeof taskColumns>,
    steps: Step[]
  ): Task {
    const dueClockTime = dueTime?.slice(0, 5) ?? null;
    const due = dueDate === null ? null : { date: dueDate, time: dueClockTime };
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

function ownedStepsOf(taskId: string | typeof task.id, userId: string) {
  const belongsToTask = eq(step.taskId, taskId);
  const ownedByUser = eq(step.userId, userId);
  return and(belongsToTask, ownedByUser);
}

function toDueColumns(due: NewTask['due']) {
  return { dueDate: due?.date ?? null, dueTime: due?.time ?? null };
}

function ownedOperation(operationId: string | undefined, userId: string) {
  const matchesOperation =
    operationId === undefined ? sql`false` : eq(task.operationId, operationId);
  const ownedByUser = eq(task.userId, userId);
  return and(matchesOperation, ownedByUser);
}
