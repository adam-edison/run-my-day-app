import { sql } from 'drizzle-orm';

import type {
  Database,
  RepositoryDatabaseClientInterface,
} from '../../src/database/database.domain';
import type {
  MigratedLoopCount,
  MigratedRoutine,
  MigratedRoutineEntry,
} from './migrated-routine.domain';

export class MigratedRoutineRepository {
  private readonly database: Database;

  constructor({ databaseClient }: { databaseClient: RepositoryDatabaseClientInterface }) {
    this.database = databaseClient.database;
  }

  async insertRoutine({ userId, name }: MigratedRoutine): Promise<string> {
    const result = await this.database.execute<{ id: string }>(
      sql`insert into "routine" ("user_id", "name") values (${userId}, ${name}) returning "id"`
    );
    const [row] = result.rows;

    if (row === undefined) {
      throw new Error('PostgreSQL returned no routine after inserting it');
    }

    return row.id;
  }

  async insertRoutineEntry({
    userId,
    routineId,
    innerRoutineId,
  }: MigratedRoutineEntry): Promise<void> {
    await this.database.execute(
      sql`insert into "routine_entry" ("user_id", "routine_id", "position", "inner_routine_id")
        values (${userId}, ${routineId}, 0, ${innerRoutineId})`
    );
  }

  async findLoopCounts(routineId: string): Promise<MigratedLoopCount[]> {
    const result = await this.database.execute<MigratedLoopCount>(
      sql`select "loop_count" as "loopCount" from "routine_entry"
        where "routine_id" = ${routineId} order by "position"`
    );
    return result.rows;
  }
}
