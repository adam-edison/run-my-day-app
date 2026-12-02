import type {
  DatabaseClientInterface,
  DatabaseTransaction,
  UserTransaction,
} from '../../../src/database/database';

export class DatabaseClientFake implements DatabaseClientInterface {
  readonly transaction = { name: 'fake transaction' } as unknown as DatabaseTransaction;
  readonly userIds: string[] = [];

  async checkAppRole(): Promise<void> {}

  async runAsUser<Result>({ userId, run }: UserTransaction<Result>): Promise<Result> {
    this.userIds.push(userId);
    return run(this.transaction);
  }

  async close(): Promise<void> {}
}
