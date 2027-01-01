import {
  type ActivityEvent,
  activityEventSchema,
  type NewActivityEvent,
  newActivityEventSchema,
} from '@run-my-day/core/activity-log';
import type { RoutineRunStart } from '@run-my-day/core/routine';
import { and, desc, eq, inArray, max, notInArray, sql } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import { task } from '../task/task.schema';
import {
  type ActivityLogRepositoryInput,
  type ActivityLogRepositoryInterface,
  runEventTypes,
} from './activity-log.domain';
import { activityLog } from './activity-log.schema';

const maxRowsPerInsert = 1000;

const eventColumns = {
  id: activityLog.id,
  occurredAt: activityLog.occurredAt,
  itemType: activityLog.itemType,
  itemId: activityLog.itemId,
  taskId: activityLog.taskId,
  runId: activityLog.runId,
  eventType: activityLog.eventType,
  changes: activityLog.changes,
};

export class ActivityLogRepository implements ActivityLogRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: ActivityLogRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async addEvents(events: NewActivityEvent[], userId: string): Promise<string[]> {
    const rows = events.map(event => this.toRow(event, userId));
    const addedIds: string[] = [];

    for (let start = 0; start < rows.length; start += maxRowsPerInsert) {
      const batch = rows.slice(start, start + maxRowsPerInsert);
      const added = await this.transaction
        .insert(activityLog)
        .values(batch)
        .returning({ id: activityLog.id });
      const batchIds = added.map(({ id }) => id);
      addedIds.push(...batchIds);
    }

    return addedIds;
  }

  async addEventWithId(event: NewActivityEvent, id: string, userId: string): Promise<string[]> {
    const row = this.toRow(event, userId);
    const added = await this.transaction
      .insert(activityLog)
      .values({ ...row, id })
      .onConflictDoNothing({ target: activityLog.id })
      .returning({ id: activityLog.id });
    return added.map(({ id: addedId }) => addedId);
  }

  async findLatestChanges(itemId: string, userId: string): Promise<ActivityEvent[]> {
    const matchesItem = eq(activityLog.itemId, itemId);
    const ownedByUser = eq(activityLog.userId, userId);
    const isNoRunEvent = notInArray(activityLog.eventType, runEventTypes);
    const ownedItem = and(matchesItem, ownedByUser, isNoRunEvent);
    const latestFirst = [desc(activityLog.occurredAt), desc(activityLog.sequence)];
    const rows = await this.transaction
      .select(eventColumns)
      .from(activityLog)
      .where(ownedItem)
      .orderBy(...latestFirst)
      .limit(1);
    return rows.map(this.toEvent);
  }

  async findItemEvents(itemIds: string[], userId: string): Promise<ActivityEvent[]> {
    const matchesItems = inArray(activityLog.itemId, itemIds);
    const ownedByUser = eq(activityLog.userId, userId);
    const ownedItems = and(matchesItems, ownedByUser);
    const rows = await this.transaction
      .select(eventColumns)
      .from(activityLog)
      .where(ownedItems)
      .orderBy(activityLog.occurredAt, activityLog.sequence);
    return rows.map(this.toEvent);
  }

  async findLatestRunStarts(userId: string): Promise<RoutineRunStart[]> {
    const isRunStart = eq(activityLog.eventType, 'runStarted');
    const isRoutine = eq(activityLog.itemType, 'routine');
    const ownedByUser = eq(activityLog.userId, userId);
    const ownedRunStarts = and(isRunStart, isRoutine, ownedByUser);
    const rows = await this.transaction
      .select({ routineId: activityLog.itemId, startedAt: max(activityLog.occurredAt) })
      .from(activityLog)
      .where(ownedRunStarts)
      .groupBy(activityLog.itemId);
    return rows.flatMap(({ routineId, startedAt }) =>
      startedAt === null ? [] : [{ routineId, startedAt: startedAt.toISOString() }]
    );
  }

  async findLastStepRuns(userId: string): Promise<ActivityEvent[]> {
    const ownedByUser = eq(activityLog.userId, userId);
    const isOfTask = eq(activityLog.playedTaskId, task.id);
    const isPlayOfTask = and(ownedByUser, isOfTask);
    const latestFirst = [desc(activityLog.playedAt), desc(activityLog.sequence)];
    const lastRun = this.transaction
      .select({ runId: activityLog.playedRunId })
      .from(activityLog)
      .where(isPlayOfTask)
      .orderBy(...latestFirst)
      .limit(1)
      .as('last_run');
    const isOfRun = eq(activityLog.playedRunId, lastRun.runId);
    const isStepOfRun = and(ownedByUser, isOfRun, isOfTask);
    const isOwnTask = eq(task.userId, userId);
    const rows = await this.transaction
      .select(eventColumns)
      .from(task)
      .innerJoinLateral(lastRun, sql`true`)
      .innerJoin(activityLog, isStepOfRun)
      .where(isOwnTask)
      .orderBy(activityLog.playedAt, activityLog.sequence);
    return rows.map(this.toEvent);
  }

  async replaceEvent(event: ActivityEvent, userId: string): Promise<void> {
    const { id, occurredAt, eventType, changes } = activityEventSchema.parse(event);
    const ownedEvent = toOwnedEventCondition(id, userId);
    await this.transaction
      .update(activityLog)
      .set({ occurredAt: new Date(occurredAt), eventType, changes })
      .where(ownedEvent);
  }

  async deleteEvent(id: string, userId: string): Promise<void> {
    const ownedEvent = toOwnedEventCondition(id, userId);
    await this.transaction.delete(activityLog).where(ownedEvent);
  }

  async findEvents(userId: string): Promise<ActivityEvent[]> {
    const ownedByUser = eq(activityLog.userId, userId);
    const rows = await this.transaction
      .select(eventColumns)
      .from(activityLog)
      .where(ownedByUser)
      .orderBy(activityLog.occurredAt, activityLog.sequence);

    return rows.map(this.toEvent);
  }

  async findSavedEventIds(ids: string[], userId: string): Promise<string[]> {
    const matchesIds = inArray(activityLog.id, ids);
    const ownedByUser = eq(activityLog.userId, userId);
    const isOwnEvent = and(matchesIds, ownedByUser);
    const rows = await this.transaction
      .select({ id: activityLog.id })
      .from(activityLog)
      .where(isOwnEvent);
    return rows.map(({ id }) => id);
  }

  private toRow(event: NewActivityEvent, userId: string): typeof activityLog.$inferInsert {
    const { occurredAt, ...checkedEvent } = newActivityEventSchema.parse(event);
    return { ...checkedEvent, occurredAt: new Date(occurredAt), userId };
  }

  private toEvent({
    occurredAt,
    taskId,
    runId,
    ...row
  }: Pick<typeof activityLog.$inferSelect, keyof typeof eventColumns>): ActivityEvent {
    const task = taskId === null ? {} : { taskId };
    const run = runId === null ? {} : { runId };
    const time = occurredAt.toISOString();
    return activityEventSchema.parse({ ...row, ...task, ...run, occurredAt: time });
  }
}

function toOwnedEventCondition(id: string, userId: string) {
  const matchesId = eq(activityLog.id, id);
  const ownedByUser = eq(activityLog.userId, userId);
  return and(matchesId, ownedByUser);
}
