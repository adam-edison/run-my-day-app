import { sql } from 'drizzle-orm';

import type {
  Database,
  RepositoryDatabaseClientInterface,
} from '../../src/database/database.domain';
import type {
  MigratedEvent,
  MigratedEventChanges,
  MigratedStatus,
  MigratedStatusEvent,
  MigratedStep,
  MigratedRepeatChange,
  MigratedRepeatEdit,
  MigratedRepeatingTask,
  MigratedTask,
  MigratedTaskStatuses,
  MigratedTaskStep,
  MigratedTaskView,
  MigratedTaskViewFilter,
  MigratedTaskWithStatus,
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

  async insertReadyTask({ userId, title }: MigratedTask): Promise<void> {
    await this.database.execute(
      sql`insert into "task" ("user_id", "title", "status") values (${userId}, ${title}, 'ready')`
    );
  }

  async insertReadyTaskWithNoPriority({ userId, title }: MigratedTask): Promise<string> {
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

  async insertBacklogTask({ userId, title }: MigratedTask): Promise<string> {
    const result = await this.database.execute<{ id: string }>(
      sql`insert into "task" ("user_id", "title", "status", "priority")
        values (${userId}, ${title}, 'backlog', 'none') returning "id"`
    );
    const [row] = result.rows;

    if (row === undefined) {
      throw new Error('PostgreSQL returned no task after inserting it');
    }

    return row.id;
  }

  async insertTaskWithStatus({
    userId,
    title,
    status,
    statusBeforeDone,
  }: MigratedTaskWithStatus): Promise<void> {
    await this.database.execute(
      sql`insert into "task" ("user_id", "title", "status", "priority", "status_before_done")
        values (${userId}, ${title}, ${status}, 'none', ${statusBeforeDone})`
    );
  }

  async findTaskStatuses(userId: string): Promise<MigratedTaskStatuses[]> {
    const result = await this.database.execute<MigratedTaskStatuses>(
      sql`select "title", "status", "status_before_done" as "statusBeforeDone"
        from "task" where "user_id" = ${userId} order by "title"`
    );
    return result.rows;
  }

  async insertTaskView({ userId, name, filter }: MigratedTaskView): Promise<string> {
    const result = await this.database.execute<{ id: string }>(
      sql`insert into "task_view" ("user_id", "name", "filter", "sorts")
        values (${userId}, ${name}, ${JSON.stringify(filter)}::jsonb, '[]'::jsonb) returning "id"`
    );
    const [row] = result.rows;

    if (row === undefined) {
      throw new Error('PostgreSQL returned no task view after inserting it');
    }

    return row.id;
  }

  async findTaskViewFilters(viewId: string): Promise<MigratedTaskViewFilter[]> {
    const result = await this.database.execute<MigratedTaskViewFilter>(
      sql`select "filter" from "task_view" where "id" = ${viewId}`
    );
    return result.rows;
  }

  async insertRepeatingTask({ userId, title, repeat }: MigratedRepeatingTask): Promise<string> {
    const result = await this.database.execute<{ id: string }>(
      sql`insert into "task" ("user_id", "title", "status", "priority", "due_date", "repeat")
        values (${userId}, ${title}, 'ready', 'none', '2026-12-16', ${JSON.stringify(repeat)}::jsonb)
        returning "id"`
    );
    const [row] = result.rows;

    if (row === undefined) {
      throw new Error('PostgreSQL returned no task after inserting it');
    }

    return row.id;
  }

  async insertRepeatEdit({ userId, taskId, old, new: next }: MigratedRepeatEdit): Promise<void> {
    const changes = JSON.stringify({ repeat: { old, new: next } });
    await this.database.execute(
      sql`insert into "activity_log" ("user_id", "occurred_at", "item_type", "item_id", "event_type", "changes")
        values (${userId}, now(), 'task', ${taskId}, 'edited', ${changes}::jsonb)`
    );
  }

  async findRepeatChanges(taskId: string): Promise<MigratedRepeatChange[]> {
    const result = await this.database.execute<MigratedRepeatChange>(
      sql`select "changes" -> 'repeat' as "repeat" from "activity_log" where "item_id" = ${taskId}`
    );
    return result.rows;
  }

  async insertEvent({
    userId,
    itemType,
    itemId,
    eventType,
    changes,
  }: MigratedEvent): Promise<void> {
    await this.database.execute(
      sql`insert into "activity_log" ("user_id", "occurred_at", "item_type", "item_id", "event_type", "changes")
        values (${userId}, now(), ${itemType}, ${itemId}, ${eventType}, ${JSON.stringify(changes)}::jsonb)`
    );
  }

  async insertStatusEvent({
    userId,
    taskId,
    status,
    occurredAt,
  }: MigratedStatusEvent): Promise<void> {
    const changes = JSON.stringify({ status: { old: 'ready', new: status } });
    await this.database.execute(
      sql`insert into "activity_log" ("user_id", "occurred_at", "item_type", "item_id", "event_type", "changes")
        values (${userId}, ${occurredAt}, 'task', ${taskId}, 'statusChanged', ${changes}::jsonb)`
    );
  }

  async findEventChanges(itemId: string): Promise<MigratedEventChanges[]> {
    const result = await this.database.execute<MigratedEventChanges>(
      sql`select "event_type" as "eventType", "changes" from "activity_log"
        where "item_id" = ${itemId} order by "event_type"`
    );
    return result.rows;
  }

  async insertStep({ userId, taskId, title }: MigratedTaskStep): Promise<void> {
    await this.database.execute(
      sql`insert into "step" ("user_id", "task_id", "position", "title", "estimate_seconds")
        values (${userId}, ${taskId}, 0, ${title}, 300)`
    );
  }

  async insertReadyStep({ userId, taskId, title }: MigratedTaskStep): Promise<void> {
    await this.database.execute(
      sql`insert into "step" ("user_id", "task_id", "position", "title", "estimate_seconds", "status")
        values (${userId}, ${taskId}, 0, ${title}, 60, 'ready')`
    );
  }

  async insertReadyStepWithOneLoop({ userId, taskId, title }: MigratedTaskStep): Promise<void> {
    await this.database.execute(
      sql`insert into "step" ("user_id", "task_id", "position", "title", "estimate_seconds", "loop_count", "status")
        values (${userId}, ${taskId}, 0, ${title}, 300, 1, 'ready')`
    );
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
}
