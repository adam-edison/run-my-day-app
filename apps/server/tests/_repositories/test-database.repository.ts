import { sql } from 'drizzle-orm';

import type {
  Database,
  RepositoryDatabaseClientInterface,
} from '../../src/database/database.domain';

export class TestDatabaseRepository {
  private readonly database: Database;

  constructor({ databaseClient }: { databaseClient: RepositoryDatabaseClientInterface }) {
    this.database = databaseClient.database;
  }

  async createDatabase(databaseName: string): Promise<void> {
    const name = sql.identifier(databaseName);
    await this.database.execute(sql`create database ${name}`);
  }

  async dropDatabase(databaseName: string): Promise<void> {
    const name = sql.identifier(databaseName);
    await this.database.execute(sql`drop database if exists ${name} with (force)`);
  }
}
