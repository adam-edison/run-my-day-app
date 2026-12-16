import {
  optionalRepeatSchema,
  type Step,
  type StepUpdate,
  type Task,
  type TaskIdRequest,
} from '@run-my-day/core/task';
import { and, eq, inArray, type SQL } from 'drizzle-orm';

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
        repeat,
      })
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
    const taskRows = new Map<string, (typeof rows)[number]['task']>();
    const stepsByTask = new Map<string, Step[]>();

    for (const { task: taskRow, step: stepRow } of rows) {
      taskRows.set(taskRow.id, taskRow);
      const steps = stepsByTask.get(taskRow.id) ?? [];
      const addedSteps = stepRow === null ? [] : [this.toStep(stepRow)];
      stepsByTask.set(taskRow.id, [...steps, ...addedSteps]);
    }

    const foundRows = [...taskRows.values()];
    return foundRows.map(row => {
      const steps = stepsByTask.get(row.id) ?? [];
      return this.toTask(row, steps);
    });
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
