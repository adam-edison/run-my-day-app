import {
  type ActivityEvent,
  activityEventSchema,
  type NewActivityEvent,
  newActivityEventSchema,
} from '@run-my-day/core/activity-log';
import { eq } from 'drizzle-orm';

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
  eventType: activityLog.eventType,
  changes: activityLog.changes,
};

export class ActivityLogRepository implements ActivityLogRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: ActivityLogRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async addEvents(events: NewActivityEvent[], userId: string): Promise<void> {
    if (events.length === 0) {
      return;
    }

    const rows = events.map(event => this.toRow(event, userId));
    await this.transaction.insert(activityLog).values(rows);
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
