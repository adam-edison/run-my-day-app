import { toTaskProgress } from '@run-my-day/core/task';

import type {
  AppliedChangeRepositoryInterface,
  AppliedChangeServiceInput,
  AppliedChangeServiceInterface,
  AppliedTaskChange,
  OnceAppliedChange,
} from './applied-change.domain';

export class AppliedChangeService implements AppliedChangeServiceInterface {
  private readonly appliedChangeRepository: AppliedChangeRepositoryInterface;
  private readonly userId: string;

  constructor({ signedInUser, appliedChangeRepository }: AppliedChangeServiceInput) {
    this.userId = signedInUser.id;
    this.appliedChangeRepository = appliedChangeRepository;
  }

  async applyOnce<Result>({
    changeId,
    apply,
    readApplied,
  }: OnceAppliedChange<Result>): Promise<Result> {
    if (changeId === undefined) {
      return apply();
    }

    const recording = await this.appliedChangeRepository.recordChange(changeId, this.userId);
    return recording === 'recorded' ? apply() : readApplied();
  }

  async recordTaskChange(
    changeId: string | undefined,
    { before, after, occurredAt }: AppliedTaskChange
  ): Promise<void> {
    if (changeId === undefined) {
      return;
    }

    const progress = { before: toTaskProgress(before), after: toTaskProgress(after) };
    const completion = { taskId: before.id, occurredAt, ...progress };
    await this.appliedChangeRepository.recordCompletion(changeId, completion, this.userId);
  }
}
