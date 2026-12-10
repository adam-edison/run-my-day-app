import type {
  Database,
  DatabaseClientInterface,
  DatabaseTransaction,
  UserTransaction,
} from '../../../src/database/database.domain';

export class DatabaseClientFake implements DatabaseClientInterface {
  readonly database = { name: 'fake database' } as unknown as Database;
  readonly transaction = { name: 'fake transaction' } as unknown as DatabaseTransaction;
  readonly userIds: string[] = [];

  async checkAppRole(): Promise<void> {}

  async runAsUser<Result>({ userId, run }: UserTransaction<Result>): Promise<Result> {
    this.userIds.push(userId);
    return run(this.transaction);
  }

  async close(): Promise<void> {}
}
