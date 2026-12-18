import type { StepGroup } from '@run-my-day/core/task';
import { and, eq, inArray } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import { stepGroup } from './step-group.schema';
import { stepGroupColumns } from './task-columns.schema';
import type {
  StepGroupRepositoryInterface,
  StepGroupRepositoryInput,
  StepGroupsInput,
} from './task.domain';

export class StepGroupRepository implements StepGroupRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: StepGroupRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async insertGroups({ taskId, groups, userId }: StepGroupsInput): Promise<StepGroup[]> {
    if (groups.length === 0) {
      return [];
    }

    const rows = groups.map(group => ({ ...group, taskId, userId }));
    const insert = this.transaction.insert(stepGroup).values(rows);
    const saved = await insert.returning(stepGroupColumns);
    return saved.map(({ id, name, loopCount }) => ({ id, name, loopCount }));
  }

  async deleteGroups(taskId: string, userId: string): Promise<void> {
    const inTask = eq(stepGroup.taskId, taskId);
    const ownedByUser = eq(stepGroup.userId, userId);
    const ownedInTask = and(inTask, ownedByUser);
    await this.transaction.delete(stepGroup).where(ownedInTask);
  }

  async findGroups(taskIds: string[], userId: string): Promise<Map<string, StepGroup[]>> {
    const groupsByTask = new Map<string, StepGroup[]>();

    if (taskIds.length === 0) {
      return groupsByTask;
    }

    const ownedByUser = eq(stepGroup.userId, userId);
    const inTasks = inArray(stepGroup.taskId, taskIds);
    const ownedInTasks = and(ownedByUser, inTasks);
    const select = this.transaction.select(stepGroupColumns).from(stepGroup);
    const rows = await select.where(ownedInTasks).orderBy(stepGroup.createdAt);

    for (const { taskId, id, name, loopCount } of rows) {
      const groups = groupsByTask.get(taskId) ?? [];
      groupsByTask.set(taskId, [...groups, { id, name, loopCount }]);
    }

    return groupsByTask;
  }
}
