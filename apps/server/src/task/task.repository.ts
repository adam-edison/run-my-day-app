import type { Step, StepGroup, StepUpdate, Task, TaskIdRequest } from '@run-my-day/core/task';
import { and, eq, inArray } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type {
  NewTask,
  StepGroupRepositoryInterface,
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
  groupId: step.groupId,
};

export class TaskRepository implements TaskRepositoryInterface {
  private readonly transaction: DatabaseTransaction;
  private readonly groupRepository: StepGroupRepositoryInterface;

  constructor({ databaseTransaction, stepGroupRepository }: TaskRepositoryInput) {
    this.transaction = databaseTransaction;
    this.groupRepository = stepGroupRepository;
  }

  async createTask({ title, status, priority, steps, groups, userId }: NewTask): Promise<Task> {
    const [row] = await this.transaction
      .insert(task)
      .values({ title, status, priority, userId })
      .returning(taskColumns);

    if (row === undefined) {
      throw new Error('PostgreSQL returned no task after inserting it');
    }

    const savedGroups = await this.groupRepository.insertGroups(row.id, groups, userId);
    const savedSteps = await this.insertSteps(row.id, steps, userId);
    return this.toTask(row, savedSteps, savedGroups);
  }

  async findTasks(userId: string): Promise<Task[]> {
    const ownedByUser = eq(task.userId, userId);

    const rows = await this.transaction
      .select(taskColumns)
      .from(task)
      .where(ownedByUser)
      .orderBy(task.createdAt, task.id);
    const taskIds = rows.map(row => row.id);
    const stepsByTask = await this.findStepsByTask(taskIds, userId);
    const groupsByTask = await this.groupRepository.findGroupsByTask(taskIds, userId);

    return rows.map(row => {
      const steps = stepsByTask.get(row.id) ?? [];
      const groups = groupsByTask.get(row.id) ?? [];
      return this.toTask(row, steps, groups);
    });
  }

  async getTask({ id }: TaskIdRequest, userId: string): Promise<Task> {
    const matchesTask = ownedTask(id, userId);
    const [row] = await this.transaction.select(taskColumns).from(task).where(matchesTask);

    if (row === undefined) {
      throw new TaskNotFoundError();
    }

    const stepsByTask = await this.findStepsByTask([row.id], userId);
    const groupsByTask = await this.groupRepository.findGroupsByTask([row.id], userId);
    const steps = stepsByTask.get(row.id) ?? [];
    const groups = groupsByTask.get(row.id) ?? [];
    return this.toTask(row, steps, groups);
  }

  async updateTask(
    { id, title, status, priority, steps, groups }: TaskUpdate,
    userId: string
  ): Promise<Task> {
    const matchesTask = ownedTask(id, userId);
    const [row] = await this.transaction
      .update(task)
      .set({ title, status, priority })
      .where(matchesTask)
      .returning(taskColumns);

    if (row === undefined) {
      throw new TaskNotFoundError();
    }

    const belongsToTask = ownedSteps([id], userId);
    await this.transaction.delete(step).where(belongsToTask);
    const savedGroups = await this.groupRepository.replaceGroups(id, groups, userId);
    const savedSteps = await this.insertSteps(id, steps, userId);
    return this.toTask(row, savedSteps, savedGroups);
  }

  async deleteTask({ id }: TaskIdRequest, userId: string): Promise<void> {
    const matchesTask = ownedTask(id, userId);
    const [row] = await this.transaction.delete(task).where(matchesTask).returning({ id: task.id });

    if (row === undefined) {
      throw new TaskNotFoundError();
    }
  }

  private async insertSteps(taskId: string, steps: StepUpdate[], userId: string): Promise<Step[]> {
    const rows = steps.map((stepUpdate, position) => ({
      ...stepUpdate,
      taskId,
      position,
      userId,
    }));

    const savedRows = await this.transaction.insert(step).values(rows).returning(stepColumns);
    const orderedRows = savedRows.sort((first, second) => first.position - second.position);
    return orderedRows.map(this.toStep);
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
    loopCount,
    status,
    timeSpentSeconds,
    groupId,
  }: Pick<typeof step.$inferSelect, keyof typeof stepColumns>): Step {
    return { id, title, estimateSeconds, loopCount, status, timeSpentSeconds, groupId };
  }

  private toTask(
    {
      id,
      title,
      status,
      priority,
      createdAt,
    }: Pick<typeof task.$inferSelect, keyof typeof taskColumns>,
    steps: Step[],
    groups: StepGroup[]
  ): Task {
    return { id, title, status, priority, createdAt: createdAt.toISOString(), steps, groups };
  }
}

function ownedTask(id: string, userId: string) {
  const matchesId = eq(task.id, id);
  const ownedByUser = eq(task.userId, userId);
  return and(matchesId, ownedByUser);
}

function ownedSteps(taskIds: string[], userId: string) {
  const belongsToTasks = inArray(step.taskId, taskIds);
  const ownedByUser = eq(step.userId, userId);
  return and(belongsToTasks, ownedByUser);
}
