import type { DatabaseTransaction } from '../database/database.domain';
import type {
  AppliedChangeRepositoryInput,
  AppliedChangeRepositoryInterface,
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
}
