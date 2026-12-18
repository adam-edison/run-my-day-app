import {
  type ActivityEvent,
  activityEventSchema,
  type NewActivityEvent,
  newActivityEventSchema,
} from '@run-my-day/core/activity-log';
import { and, desc, eq, inArray } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type {
  ActivityLogRepositoryInput,
  ActivityLogRepositoryInterface,
} from './activity-log.domain';
import { activityLog } from './activity-log.schema';

const eventColumns = {
  id: activityLog.id,
  occurredAt: activityLog.occurredAt,
  itemType: activityLog.itemType,
  itemId: activityLog.itemId,
  taskId: activityLog.taskId,
  eventType: activityLog.eventType,
  changes: activityLog.changes,
};

export class ActivityLogRepository implements ActivityLogRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: ActivityLogRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async addEvents(events: NewActivityEvent[], userId: string): Promise<string[]> {
    if (events.length === 0) {
      return [];
    }

    const rows = events.map(event => this.toRow(event, userId));
    const added = await this.transaction
      .insert(activityLog)
      .values(rows)
      .returning({ id: activityLog.id });
    return added.map(({ id }) => id);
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

  async findLatestEvents(itemId: string, userId: string): Promise<ActivityEvent[]> {
    const matchesItem = eq(activityLog.itemId, itemId);
    const ownedByUser = eq(activityLog.userId, userId);
    const ownedItem = and(matchesItem, ownedByUser);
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

  private toRow(event: NewActivityEvent, userId: string): typeof activityLog.$inferInsert {
    const { occurredAt, ...checkedEvent } = newActivityEventSchema.parse(event);
    return { ...checkedEvent, occurredAt: new Date(occurredAt), userId };
  }

  private toEvent({
    occurredAt,
    taskId,
    ...row
  }: Pick<typeof activityLog.$inferSelect, keyof typeof eventColumns>): ActivityEvent {
    const task = taskId === null ? {} : { taskId };
    return activityEventSchema.parse({ ...row, ...task, occurredAt: occurredAt.toISOString() });
  }
}

function toOwnedEventCondition(id: string, userId: string) {
  const matchesId = eq(activityLog.id, id);
  const ownedByUser = eq(activityLog.userId, userId);
  return and(matchesId, ownedByUser);
}
