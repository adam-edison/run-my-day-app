import { sql } from 'drizzle-orm';

import type { Database } from '../database/database.domain';
import type { DayEndRepositoryInput, DayEndRepositoryInterface } from './day-end.domain';

export class DayEndRepository implements DayEndRepositoryInterface {
  private readonly database: Database;

  constructor({ authDatabaseClient }: DayEndRepositoryInput) {
    this.database = authDatabaseClient.database;
  }

  async findUserIds(): Promise<string[]> {
    const result = await this.database.execute<{ id: string }>(sql`select "id" from "user"`);
    return result.rows.map(row => row.id);
  }
}
