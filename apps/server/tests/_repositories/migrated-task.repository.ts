import { sql } from 'drizzle-orm';

import type {
  Database,
  RepositoryDatabaseClientInterface,
} from '../../src/database/database.domain';
import type {
  MigratedRepeatEvent,
  MigratedRepeats,
  MigratedRepeatTask,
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

  async insertRepeatTask({ userId, title, repeat }: MigratedRepeatTask): Promise<string> {
    const result = await this.database.execute<{ id: string }>(
      sql`insert into "task" ("user_id", "title", "status", "due_date", "repeat")
        values (${userId}, ${title}, 'ready', '2026-06-01', ${JSON.stringify(repeat)}::jsonb)
        returning "id"`
    );
    const [row] = result.rows;

    if (row === undefined) {
      throw new Error('PostgreSQL returned no task after inserting it');
    }

    return row.id;
  }

  async insertRepeatEvent({ userId, taskId, repeat }: MigratedRepeatEvent): Promise<void> {
    const changes = { repeat: { old: null, new: repeat } };
    await this.database.execute(
      sql`insert into "activity_log"
        ("user_id", "occurred_at", "item_type", "item_id", "event_type", "changes")
        values (${userId}, now(), 'task', ${taskId}, 'edited', ${JSON.stringify(changes)}::jsonb)`
    );
  }

  async findRepeats(taskId: string): Promise<MigratedRepeats[]> {
    const result = await this.database.execute<MigratedRepeats>(
      sql`select "task"."repeat" as "taskRepeat", "activity_log"."changes" -> 'repeat' as "eventRepeat"
        from "task" join "activity_log" on "activity_log"."item_id" = "task"."id"
        where "task"."id" = ${taskId}`
    );
    return result.rows;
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

  async findNotes(taskId: string): Promise<string | undefined> {
    const result = await this.database.execute<{ notes: string }>(
      sql`select "notes" from "task" where "id" = ${taskId}`
    );
    return result.rows[0]?.notes;
  }
}
