import { sql } from 'drizzle-orm';

import type {
  Database,
  RepositoryDatabaseClientInterface,
} from '../../src/database/database.domain';
import type {
  MigratedActivityChanges,
  MigratedActivityEventInsert,
  MigratedGroupId,
  MigratedLoopCount,
  MigratedPriority,
  MigratedStatus,
  MigratedStep,
  MigratedStepInsert,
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

  async insertReadyTask({ userId, title }: MigratedTask): Promise<string> {
    const result = await this.database.execute<{ id: string }>(
      sql`insert into "task" ("user_id", "title", "status", "priority")
        values (${userId}, ${title}, 'ready', 'none') returning "id"`
    );
    const [row] = result.rows;

    if (row === undefined) {
      throw new Error('PostgreSQL returned no task after inserting it');
    }

    return row.id;
  }

  async insertStep({ userId, taskId, title }: MigratedStepInsert): Promise<string> {
    const result = await this.database.execute<{ id: string }>(
      sql`insert into "step" ("user_id", "task_id", "position", "title", "estimate_seconds", "status")
        values (${userId}, ${taskId}, 0, ${title}, 300, 'ready') returning "id"`
    );
    const [row] = result.rows;

    if (row === undefined) {
      throw new Error('PostgreSQL returned no step after inserting it');
    }

    return row.id;
  }

  async insertLoopedStep({ userId, taskId, title }: MigratedStepInsert): Promise<string> {
    const result = await this.database.execute<{ id: string }>(
      sql`insert into "step" ("user_id", "task_id", "position", "title", "estimate_seconds", "loop_count", "status")
        values (${userId}, ${taskId}, 0, ${title}, 300, 1, 'ready') returning "id"`
    );
    const [row] = result.rows;

    if (row === undefined) {
      throw new Error('PostgreSQL returned no step after inserting it');
    }

    return row.id;
  }

  async insertActivityEvent({ userId, itemId, eventType, changes }: MigratedActivityEventInsert) {
    const changesText = JSON.stringify(changes);
    await this.database.execute(
      sql`insert into "activity_log" ("user_id", "occurred_at", "item_type", "item_id", "event_type", "changes")
        values (${userId}, now(), 'task', ${itemId}, ${eventType}, ${changesText}::jsonb)`
    );
  }

  async findLoopCounts(taskId: string): Promise<MigratedLoopCount[]> {
    const result = await this.database.execute<MigratedLoopCount>(
      sql`select "loop_count" as "loopCount" from "step" where "task_id" = ${taskId}`
    );
    return result.rows;
  }

  async findGroupIds(taskId: string): Promise<MigratedGroupId[]> {
    const result = await this.database.execute<MigratedGroupId>(
      sql`select "group_id" as "groupId" from "step" where "task_id" = ${taskId}`
    );
    return result.rows;
  }

  async findActivityChanges(itemId: string): Promise<MigratedActivityChanges[]> {
    const result = await this.database.execute<MigratedActivityChanges>(
      sql`select "changes" from "activity_log" where "item_id" = ${itemId}`
    );
    return result.rows;
  }
}
