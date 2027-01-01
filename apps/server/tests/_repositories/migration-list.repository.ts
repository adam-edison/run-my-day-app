import { sql } from 'drizzle-orm';

import type {
  Database,
  RepositoryDatabaseClientInterface,
} from '../../src/database/database.domain';

export class MigrationListRepository {
  private readonly database: Database;

  constructor({ databaseClient }: { databaseClient: RepositoryDatabaseClientInterface }) {
    this.database = databaseClient.database;
  }

  async removeColumnsOfDrizzle1(): Promise<void> {
    await this.database.execute(
      sql`alter table drizzle.__drizzle_migrations drop column name, drop column applied_at`
    );
  }

  async findNames(): Promise<string[]> {
    const result = await this.database.execute<{ name: string }>(
      sql`select name from drizzle.__drizzle_migrations order by name collate "C"`
    );
    return result.rows.map(row => row.name);
  }
}
