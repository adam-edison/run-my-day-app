import { and, eq } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type {
  AppliedChangeRepositoryInput,
  AppliedChangeRepositoryInterface,
  AppliedCompletion,
  ChangeRecording,
} from './applied-change.domain';
import { appliedChange } from './applied-change.schema';

export class AppliedChangeRepository implements AppliedChangeRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: AppliedChangeRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async recordChange(changeId: string, userId: string): Promise<ChangeRecording> {
    const target = [appliedChange.userId, appliedChange.changeId];
    const rows = await this.transaction
      .insert(appliedChange)
      .values({ changeId, userId })
      .onConflictDoNothing({ target })
      .returning({ id: appliedChange.id });
    return rows.length > 0 ? 'recorded' : 'alreadyApplied';
  }

  async recordCompletion(
    changeId: string,
    completion: AppliedCompletion,
    userId: string
  ): Promise<void> {
    const ownedChange = toOwnedChangeCondition(changeId, userId);
    await this.transaction.update(appliedChange).set({ completion }).where(ownedChange);
  }

  async findCompletions(changeId: string, userId: string): Promise<AppliedCompletion[]> {
    const ownedChange = toOwnedChangeCondition(changeId, userId);
    const rows = await this.transaction
      .select({ completion: appliedChange.completion })
      .from(appliedChange)
      .where(ownedChange);
    return rows.flatMap(({ completion }) => (completion === null ? [] : [completion]));
  }
}

function toOwnedChangeCondition(changeId: string, userId: string) {
  const matchesChange = eq(appliedChange.changeId, changeId);
  const ownedByUser = eq(appliedChange.userId, userId);
  return and(matchesChange, ownedByUser);
}
