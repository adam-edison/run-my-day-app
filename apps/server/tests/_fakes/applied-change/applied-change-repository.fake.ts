import type {
  AppliedChangeRepositoryInterface,
  AppliedCompletion,
  ChangeRecording,
} from '../../../src/applied-change/applied-change.domain';

export class AppliedChangeRepositoryFake implements AppliedChangeRepositoryInterface {
  private readonly changeKeys = new Set<string>();
  private readonly completions = new Map<string, AppliedCompletion>();

  async recordChange(changeId: string, userId: string): Promise<ChangeRecording> {
    const key = `${userId} ${changeId}`;

    if (this.changeKeys.has(key)) {
      return 'alreadyApplied';
    }

    this.changeKeys.add(key);
    return 'recorded';
  }

  async recordCompletion(
    changeId: string,
    completion: AppliedCompletion,
    userId: string
  ): Promise<void> {
    this.completions.set(`${userId} ${changeId}`, structuredClone(completion));
  }

  async findCompletions(changeId: string, userId: string): Promise<AppliedCompletion[]> {
    const completion = this.completions.get(`${userId} ${changeId}`);
    return completion === undefined ? [] : [structuredClone(completion)];
  }
}
