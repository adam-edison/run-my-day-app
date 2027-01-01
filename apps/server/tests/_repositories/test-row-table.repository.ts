import { sql } from 'drizzle-orm';
import { generateDrizzleJson, generateMigration } from 'drizzle-kit/api-postgres';

import type {
  Database,
  RepositoryDatabaseClientInterface,
} from '../../src/database/database.domain';
import { testRow } from './test-row.schema';

export class TestRowTableRepository {
  private readonly database: Database;

  constructor({ databaseClient }: { databaseClient: RepositoryDatabaseClientInterface }) {
    this.database = databaseClient.database;
  }

  async createTable(): Promise<void> {
    const emptySchema = await generateDrizzleJson({});
    const testRowSchema = await generateDrizzleJson({ testRow });
    const statements = await generateMigration(emptySchema, testRowSchema);

    for (const statement of statements) {
      await this.database.execute(sql.raw(statement));
    }
  }

  async grantDataPermissions(roleName: string): Promise<void> {
    const role = sql.identifier(roleName);
    await this.database.execute(sql`grant select, insert, update, delete on ${testRow} to ${role}`);
  }
}
