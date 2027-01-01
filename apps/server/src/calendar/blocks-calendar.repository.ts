import { and, eq, notInArray, sql } from 'drizzle-orm';

import type { GoogleCalendar } from '@run-my-day/core/calendar';

import type { DatabaseTransaction } from '../database/database.domain';
import { blocksCalendar } from './blocks-calendar.schema';
import type {
  BlocksCalendarRepositoryInput,
  BlocksCalendarRepositoryInterface,
  CalendarLastRead,
  StoredBlocksCalendar,
} from './blocks-calendar.domain';

export class BlocksCalendarRepository implements BlocksCalendarRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: BlocksCalendarRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async listBlocksCalendars(userId: string): Promise<StoredBlocksCalendar[]> {
    const ownedByUser = eq(blocksCalendar.userId, userId);
    return this.transaction
      .select({
        id: blocksCalendar.calendarId,
        name: blocksCalendar.name,
        lastReadAt: blocksCalendar.lastReadAt,
      })
      .from(blocksCalendar)
      .where(ownedByUser)
      .orderBy(blocksCalendar.calendarId);
  }

  async replaceBlocksCalendars(userId: string, calendars: GoogleCalendar[]): Promise<void> {
    const calendarIds = calendars.map(calendar => calendar.id);
    const ownedByUser = eq(blocksCalendar.userId, userId);
    const isNotChosen = notInArray(blocksCalendar.calendarId, calendarIds);
    const isRemoved = and(ownedByUser, isNotChosen);
    await this.transaction.delete(blocksCalendar).where(isRemoved);

    if (calendars.length === 0) {
      return;
    }

    const rows = calendars.map(({ id, name }) => ({ userId, calendarId: id, name }));
    await this.transaction
      .insert(blocksCalendar)
      .values(rows)
      .onConflictDoUpdate({
        target: [blocksCalendar.userId, blocksCalendar.calendarId],
        set: { name: sql`excluded.name` },
      });
  }

  async saveLastReadAt({ userId, calendarId, lastReadAt }: CalendarLastRead): Promise<void> {
    const ownedByUser = eq(blocksCalendar.userId, userId);
    const hasId = eq(blocksCalendar.calendarId, calendarId);
    const isCalendar = and(ownedByUser, hasId);
    await this.transaction.update(blocksCalendar).set({ lastReadAt }).where(isCalendar);
  }

  async deleteBlocksCalendars(userId: string): Promise<void> {
    const ownedByUser = eq(blocksCalendar.userId, userId);
    const deletion = this.transaction.delete(blocksCalendar);
    await deletion.where(ownedByUser);
  }
}
