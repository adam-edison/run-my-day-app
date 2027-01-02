import { sql } from 'drizzle-orm';

import type {
  Database,
  RepositoryDatabaseClientInterface,
} from '../../src/database/database.domain';

export class MigratedUserRepository {
  private readonly database: Database;

  constructor({ databaseClient }: { databaseClient: RepositoryDatabaseClientInterface }) {
    this.database = databaseClient.database;
  }

  async insertUser(name: string, email: string): Promise<void> {
    await this.database.execute(sql`INSERT INTO "user" (name, email) VALUES (${name}, ${email})`);
  }
}
