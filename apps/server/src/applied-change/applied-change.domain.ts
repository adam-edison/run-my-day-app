import type { Completion } from '@run-my-day/core/task';

import type { SignedInUser } from '../authentication/authentication.domain';
import type { DatabaseTransaction } from '../database/database.domain';

export type ChangeRecording = 'recorded' | 'alreadyApplied';

export interface AppliedCompletion extends Completion {
  taskId: string;
  occurredAt: string;
}

export interface AppliedChangeRepositoryInterface {
  recordChange(changeId: string, userId: string): Promise<ChangeRecording>;
  recordCompletion(changeId: string, completion: AppliedCompletion, userId: string): Promise<void>;
  findCompletions(changeId: string, userId: string): Promise<AppliedCompletion[]>;
}

export interface AppliedChangeRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface OnceAppliedChange<Result> {
  changeId: string | undefined;
  apply: () => Promise<Result>;
  readApplied: () => Promise<Result>;
}

export interface AppliedChangeServiceInterface {
  applyOnce<Result>(change: OnceAppliedChange<Result>): Promise<Result>;
}

export interface AppliedChangeServiceInput {
  signedInUser: SignedInUser;
  appliedChangeRepository: AppliedChangeRepositoryInterface;
}
