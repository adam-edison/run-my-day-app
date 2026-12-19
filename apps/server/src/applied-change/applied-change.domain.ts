import type { SignedInUser } from '../authentication/authentication.domain';
import type { DatabaseTransaction } from '../database/database.domain';

export type ChangeRecording = 'recorded' | 'alreadyApplied';

export interface AppliedChangeRepositoryInterface {
  recordChange(changeId: string, userId: string): Promise<ChangeRecording>;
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
