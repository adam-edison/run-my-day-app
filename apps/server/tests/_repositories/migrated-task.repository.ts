import { sql } from 'drizzle-orm';

import type {
  Database,
  RepositoryDatabaseClientInterface,
} from '../../src/database/database.domain';
import type {
  MigratedPriority,
  MigratedStatus,
  MigratedStep,
  MigratedTask,
} from './migrated-task.domain';

export class MigratedTaskRepository {
  private readonly database: Database;

  constructor({ databaseClient }: { databaseClient: RepositoryDatabaseClientInterface }) {
    this.database = databaseClient.database;
  }

  async insertTask({ userId, title }: MigratedTask): Promise<string> {
    const result = await this.database.execute<{ id: string }>(
      sql`insert into "task" ("user_id", "title") values (${userId}, ${title}) returning "id"`
    );
    const [row] = result.rows;

    if (row === undefined) {
      throw new Error('PostgreSQL returned no task after inserting it');
    }

    return row.id;
  }

  async findSteps(taskId: string): Promise<MigratedStep[]> {
    const result = await this.database.execute<MigratedStep>(
      sql`select "user_id" as "userId", "position", "title", "estimate_seconds" as "estimateSeconds"
        from "step" where "task_id" = ${taskId} order by "position"`
    );
    return result.rows;
  }

  async findStatuses(taskId: string): Promise<MigratedStatus[]> {
    const result = await this.database.execute<MigratedStatus>(
      sql`select 'task' as "item", "status" from "task" where "id" = ${taskId}
        union all
        select 'step' as "item", "status" from "step" where "task_id" = ${taskId}`
    );
    return result.rows;
  }

  async findPriorities(taskId: string): Promise<MigratedPriority[]> {
    const result = await this.database.execute<MigratedPriority>(
      sql`select "priority" from "task" where "id" = ${taskId}`
    );
    return result.rows;
  }
}
