import type { UserTransaction } from '../../../src/database/database.domain';
import { DatabaseClientFake } from './database-client.fake';

export class HeldDatabaseClientFake extends DatabaseClientFake {
  private readonly commits: (() => void)[] = [];
  private isHolding = false;

  get heldCommitCount(): number {
    return this.commits.length;
  }

  holdCommits(): void {
    this.isHolding = true;
  }

  commitHeld(): void {
    this.isHolding = false;
    this.commits.splice(0).forEach(commit => commit());
  }

  override async runAsUser<Result>(transaction: UserTransaction<Result>): Promise<Result> {
    const result = await super.runAsUser(transaction);

    if (this.isHolding) {
      await new Promise<void>(resolve => this.commits.push(resolve));
    }

    return result;
  }
}
