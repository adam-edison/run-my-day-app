import { sql } from 'drizzle-orm';

import type {
  Database,
  RepositoryDatabaseClientInterface,
} from '../../src/database/database.domain';
import type { MigratedCompletion } from './migrated-task.domain';

export class MigratedCompletionRepository {
  private readonly database: Database;

  constructor({ databaseClient }: { databaseClient: RepositoryDatabaseClientInterface }) {
    this.database = databaseClient.database;
  }

  async insertCompletion({ userId, completion }: MigratedCompletion): Promise<void> {
    await this.database.execute(
      sql`insert into "applied_change" ("user_id", "change_id", "completion")
        values (${userId}, gen_random_uuid(), ${JSON.stringify(completion)}::jsonb)`
    );
  }

  async findCompletions(userId: string): Promise<object[]> {
    const result = await this.database.execute<{ completion: object }>(
      sql`select "completion" from "applied_change" where "user_id" = ${userId}`
    );
    return result.rows.map(row => row.completion);
  }
}
