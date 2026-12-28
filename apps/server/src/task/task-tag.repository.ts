import { toTagIds } from '@run-my-day/core/label';
import { and, eq, inArray } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import { taskTag } from './task-tag.schema';
import type {
  TaskTagRepositoryInput,
  TaskTagRepositoryInterface,
  TaskTagsInput,
} from './task.domain';

export class TaskTagRepository implements TaskTagRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: TaskTagRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async saveTagIds({ taskId, tagIds, userId }: TaskTagsInput): Promise<string[]> {
    const inTask = eq(taskTag.taskId, taskId);
    const ownedByUser = eq(taskTag.userId, userId);
    const ownedInTask = and(inTask, ownedByUser);
    await this.transaction.delete(taskTag).where(ownedInTask);
    const savedIds = toTagIds(tagIds);

    if (savedIds.length > 0) {
      const rows = savedIds.map(tagId => ({ taskId, tagId, userId }));
      await this.transaction.insert(taskTag).values(rows);
    }

    return savedIds;
  }

  async findTagIds(taskIds: string[], userId: string): Promise<Map<string, string[]>> {
    const tagIdsByTask = new Map<string, string[]>();

    if (taskIds.length === 0) {
      return tagIdsByTask;
    }

    const ownedByUser = eq(taskTag.userId, userId);
    const inTasks = inArray(taskTag.taskId, taskIds);
    const ownedInTasks = and(ownedByUser, inTasks);
    const columns = { taskId: taskTag.taskId, tagId: taskTag.tagId };
    const rows = await this.transaction
      .select(columns)
      .from(taskTag)
      .where(ownedInTasks)
      .orderBy(taskTag.taskId, taskTag.tagId);

    for (const { taskId, tagId } of rows) {
      const tagIds = tagIdsByTask.get(taskId) ?? [];
      tagIdsByTask.set(taskId, [...tagIds, tagId]);
    }

    return tagIdsByTask;
  }
}
