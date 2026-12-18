import { sql } from 'drizzle-orm';

import type {
  Database,
  RepositoryDatabaseClientInterface,
} from '../../src/database/database.domain';

export class TestCalendarConnectionRepository {
  private readonly database: Database;

  constructor({ databaseClient }: { databaseClient: RepositoryDatabaseClientInterface }) {
    this.database = databaseClient.database;
  }

  async findStoredRows(userId: string): Promise<string[]> {
    const result = await this.database.execute<{ row: string }>(sql`
      SELECT row_to_json(connection)::text AS row
      FROM google_calendar_connection AS connection
      WHERE user_id = ${userId}
    `);
    return result.rows.map(({ row }) => row);
  }
}
