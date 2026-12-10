import { sql } from 'drizzle-orm';

import type {
  Database,
  RepositoryDatabaseClientInterface,
} from '../../src/database/database.domain';
import { testRow } from './test-row.schema';

export class SchemaChangeRepository {
  private readonly database: Database;

  constructor({ databaseClient }: { databaseClient: RepositoryDatabaseClientInterface }) {
    this.database = databaseClient.database;
  }

  async createTable(tableName: string): Promise<void> {
    const table = sql.identifier(tableName);
    await this.database.execute(sql`create table ${table} (id uuid primary key)`);
  }

  async addColumnToTestRows(columnName: string): Promise<void> {
    const column = sql.identifier(columnName);
    await this.database.execute(sql`alter table ${testRow} add column ${column} text`);
  }

  async turnOffTestRowSecurity(): Promise<void> {
    await this.database.execute(sql`alter table ${testRow} disable row level security`);
  }

  async dropTestRows(): Promise<void> {
    await this.database.execute(sql`drop table ${testRow}`);
  }
}
