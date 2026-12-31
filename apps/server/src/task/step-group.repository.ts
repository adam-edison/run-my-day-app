import type { StepGroup } from '@run-my-day/core/task';
import { and, eq, inArray } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import { stepGroup } from './step-group.schema';
import { stepGroupColumns } from './task-columns.schema';
import { toStepGroup } from './task-rows.schema';
import type {
  SavedStepGroup,
  StepGroupRepositoryInterface,
  StepGroupRepositoryInput,
  StepGroupsInput,
} from './task.domain';

export class StepGroupRepository implements StepGroupRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: StepGroupRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async insertGroups({ taskId, groups, userId }: StepGroupsInput): Promise<SavedStepGroup[]> {
    const saved: SavedStepGroup[] = [];
    const outerGroups = groups.filter(group => group.parentGroupId == null);
    const innerGroups = groups.filter(group => group.parentGroupId != null);

    for (const group of [...outerGroups, ...innerGroups]) {
      const outer = saved.find(({ requestedId }) => requestedId === group.parentGroupId);
      const row = { ...group, parentGroupId: outer?.group.id, taskId, userId };
      const kept = await this.insertFreeGroup(row);
      const inserted =
        kept.length > 0 ? kept : await this.insertFreeGroup({ ...row, id: undefined });
      saved.push(...inserted.map(row => ({ requestedId: group.id, group: toStepGroup(row) })));
    }

    return saved;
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
    const rows = await select.where(ownedInTasks).orderBy(stepGroup.position, stepGroup.sequence);

    for (const row of rows) {
      const groups = groupsByTask.get(row.taskId) ?? [];
      const group = toStepGroup(row);
      groupsByTask.set(row.taskId, [...groups, group]);
    }

    return groupsByTask;
  }

  private insertFreeGroup(row: typeof stepGroup.$inferInsert) {
    const insert = this.transaction.insert(stepGroup).values(row);
    return insert.onConflictDoNothing({ target: stepGroup.id }).returning(stepGroupColumns);
  }
}
