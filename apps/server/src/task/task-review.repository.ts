import { and, eq } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type {
  TaskRepositoryInput,
  TaskReviewRepositoryInterface,
  TaskReviewUpdate,
} from './task.domain';
import { TaskNotFoundError } from './task.error';
import { task } from './task.schema';

export class TaskReviewRepository implements TaskReviewRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: TaskRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async saveReview(
    { id, status, snoozedUntil, duplicateOfTaskId }: TaskReviewUpdate,
    userId: string
  ): Promise<void> {
    const matchesId = eq(task.id, id);
    const ownedByUser = eq(task.userId, userId);
    const matchesTask = and(matchesId, ownedByUser);
    const snoozeMoment = snoozedUntil === null ? null : new Date(snoozedUntil);
    const [row] = await this.transaction
      .update(task)
      .set({ status, snoozedUntil: snoozeMoment, duplicateOfTaskId })
      .where(matchesTask)
      .returning({ id: task.id });

    if (row === undefined) {
      throw new TaskNotFoundError();
    }
  }
}
