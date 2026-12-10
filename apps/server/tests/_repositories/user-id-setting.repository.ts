import { sql } from 'drizzle-orm';

import type {
  Database,
  DatabaseTransaction,
  RepositoryDatabaseClientInterface,
} from '../../src/database/database.domain';
import type { UserIdSetting } from './user-id-setting.domain';

const userIdStatement = sql`select coalesce(current_setting('app.user_id', true), '') as "userId"`;

export class UserIdSettingRepository {
  private readonly database: Database;

  constructor({ databaseClient }: { databaseClient: RepositoryDatabaseClientInterface }) {
    this.database = databaseClient.database;
  }

  async findUserIdSetting(): Promise<UserIdSetting[]> {
    const result = await this.database.execute<UserIdSetting>(userIdStatement);
    return result.rows;
  }

  async findTransactionUserId(transaction: DatabaseTransaction): Promise<UserIdSetting[]> {
    const result = await transaction.execute<UserIdSetting>(userIdStatement);
    return result.rows;
  }
}
