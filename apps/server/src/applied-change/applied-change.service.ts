import type {
  AppliedChangeRepositoryInterface,
  AppliedChangeServiceInput,
  AppliedChangeServiceInterface,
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
}
