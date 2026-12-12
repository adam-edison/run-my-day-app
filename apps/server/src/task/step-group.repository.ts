import type { StepGroup } from '@run-my-day/core/task';
import { and, eq, inArray } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type { StepGroupRepositoryInput, StepGroupRepositoryInterface } from './task.domain';
import { stepGroup } from './step-group.schema';

const groupColumns = {
  id: stepGroup.id,
  taskId: stepGroup.taskId,
  position: stepGroup.position,
  title: stepGroup.title,
  loopCount: stepGroup.loopCount,
  parentGroupId: stepGroup.parentGroupId,
};

export class StepGroupRepository implements StepGroupRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: StepGroupRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async replaceGroups(taskId: string, groups: StepGroup[], userId: string): Promise<StepGroup[]> {
    const groupsOfTask = ownedGroups([taskId], userId);
    await this.transaction.delete(stepGroup).where(groupsOfTask);
    return this.insertGroups(taskId, groups, userId);
  }

  async insertGroups(taskId: string, groups: StepGroup[], userId: string): Promise<StepGroup[]> {
    if (groups.length === 0) {
      return [];
    }

    const rows = groups.map((group, position) => ({ ...group, taskId, position, userId }));
    const savedRows = await this.transaction.insert(stepGroup).values(rows).returning(groupColumns);
    const orderedRows = savedRows.sort((first, second) => first.position - second.position);
    return orderedRows.map(this.toGroup);
  }

  async findGroupsByTask(taskIds: string[], userId: string): Promise<Map<string, StepGroup[]>> {
    const groupsByTask = new Map<string, StepGroup[]>();
    const belongsToTasks = ownedGroups(taskIds, userId);
    const rows = await this.transaction
      .select(groupColumns)
      .from(stepGroup)
      .where(belongsToTasks)
      .orderBy(stepGroup.position);

    for (const row of rows) {
      const groups = groupsByTask.get(row.taskId) ?? [];
      const group = this.toGroup(row);
      groupsByTask.set(row.taskId, [...groups, group]);
    }

    return groupsByTask;
  }

  private toGroup({
    id,
    title,
    loopCount,
    parentGroupId,
  }: Pick<typeof stepGroup.$inferSelect, keyof typeof groupColumns>): StepGroup {
    return { id, title, loopCount, parentGroupId };
  }
}

function ownedGroups(taskIds: string[], userId: string) {
  const belongsToTasks = inArray(stepGroup.taskId, taskIds);
  const ownedByUser = eq(stepGroup.userId, userId);
  return and(belongsToTasks, ownedByUser);
}
