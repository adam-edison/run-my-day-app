import { and, eq, inArray } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type {
  CalendarWatch,
  CalendarWatchRepositoryInput,
  CalendarWatchRepositoryInterface,
} from './calendar-watch.domain';
import { calendarWatch } from './calendar-watch.schema';

export class CalendarWatchRepository implements CalendarWatchRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: CalendarWatchRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  listWatches(userId: string): Promise<CalendarWatch[]> {
    const ownedByUser = eq(calendarWatch.userId, userId);
    return this.transaction
      .select({
        userId: calendarWatch.userId,
        calendarId: calendarWatch.calendarId,
        channelId: calendarWatch.channelId,
        resourceId: calendarWatch.resourceId,
        address: calendarWatch.address,
        expiresAt: calendarWatch.expiresAt,
      })
      .from(calendarWatch)
      .where(ownedByUser);
  }

  async saveWatch(watch: CalendarWatch): Promise<void> {
    const { channelId, resourceId, address, expiresAt } = watch;
    await this.transaction
      .insert(calendarWatch)
      .values(watch)
      .onConflictDoUpdate({
        target: [calendarWatch.userId, calendarWatch.calendarId],
        set: { channelId, resourceId, address, expiresAt },
      });
  }

  async deleteWatches(userId: string, watches: CalendarWatch[]): Promise<void> {
    const channelIds = watches.map(watch => watch.channelId);
    const ownedByUser = eq(calendarWatch.userId, userId);
    const isListed = inArray(calendarWatch.channelId, channelIds);
    const isDeleted = and(ownedByUser, isListed);
    await this.transaction.delete(calendarWatch).where(isDeleted);
  }
}
