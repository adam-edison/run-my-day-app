import {
  type ActivityEvent,
  activityEventSchema,
  type NewActivityEvent,
  newActivityEventSchema,
  taskEditedActivityEventSchema,
} from '@run-my-day/core/activity-log';
import { and, eq, gte } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type {
  ActivityLogRepositoryInput,
  ActivityLogRepositoryInterface,
  OpenEditEventQuery,
  TaskEditedEvent,
} from './activity-log.domain';
import { activityLog } from './activity-log.schema';

const eventColumns = {
  id: activityLog.id,
  occurredAt: activityLog.occurredAt,
  itemType: activityLog.itemType,
  itemId: activityLog.itemId,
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

  async findOpenEditEvents(
    { id, itemId, since }: OpenEditEventQuery,
    userId: string
  ): Promise<TaskEditedEvent[]> {
    const ownedEvent = toOwnedEventCondition(id, userId);
    const matchesItem = eq(activityLog.itemId, itemId);
    const isEdit = eq(activityLog.eventType, 'edited');
    const sinceDate = new Date(since);
    const changedSince = gte(activityLog.occurredAt, sinceDate);
    const isOpenEdit = and(ownedEvent, matchesItem, isEdit, changedSince);
    const rows = await this.transaction.select(eventColumns).from(activityLog).where(isOpenEdit);
    const events = rows.map(this.toEvent);
    return events.filter(event => event.eventType === 'edited');
  }

  async replaceEditedEvent(event: TaskEditedEvent, userId: string): Promise<void> {
    const { id, occurredAt, changes } = taskEditedActivityEventSchema.parse(event);
    const ownedEvent = toOwnedEventCondition(id, userId);
    await this.transaction
      .update(activityLog)
      .set({ occurredAt: new Date(occurredAt), changes })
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
    ...row
  }: Pick<typeof activityLog.$inferSelect, keyof typeof eventColumns>): ActivityEvent {
    return activityEventSchema.parse({ ...row, occurredAt: occurredAt.toISOString() });
  }
}

function toOwnedEventCondition(id: string, userId: string) {
  const matchesId = eq(activityLog.id, id);
  const ownedByUser = eq(activityLog.userId, userId);
  return and(matchesId, ownedByUser);
}
