import type { BlocksCalendar, GoogleCalendar } from '@run-my-day/core/calendar';

import type { DatabaseTransaction } from '../database/database.domain';

export interface StoredBlocksCalendar extends GoogleCalendar {
  lastReadAt: Date | null;
}

export interface CalendarLastRead {
  userId: string;
  calendarId: string;
  lastReadAt: Date;
}

export interface BlocksCalendarRepositoryInterface {
  listBlocksCalendars(userId: string): Promise<StoredBlocksCalendar[]>;
  replaceBlocksCalendars(userId: string, calendars: GoogleCalendar[]): Promise<void>;
  saveLastReadAt(lastRead: CalendarLastRead): Promise<void>;
  deleteBlocksCalendars(userId: string): Promise<void>;
}

export interface BlocksCalendarRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export function toBlocksCalendars(
  stored: StoredBlocksCalendar[],
  calendars: GoogleCalendar[]
): BlocksCalendar[] {
  const listed = calendars.flatMap(({ id, name }) =>
    stored.filter(calendar => calendar.id === id).map(calendar => ({ ...calendar, name }))
  );
  const missing = stored.filter(({ id }) => !calendars.some(calendar => calendar.id === id));
  return [...listed, ...missing].map(({ id, name, lastReadAt }) => ({
    id,
    name,
    lastReadAt: lastReadAt?.toISOString() ?? null,
  }));
}
