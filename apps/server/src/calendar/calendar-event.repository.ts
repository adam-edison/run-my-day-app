import { and, desc, eq, sql } from 'drizzle-orm';

import type { CalendarEvent } from '@run-my-day/core/calendar';

import type { DatabaseTransaction } from '../database/database.domain';
import { blocksCalendar } from './blocks-calendar.schema';
import type {
  CalendarEventRepositoryInput,
  CalendarEventRepositoryInterface,
  EventReplacement,
} from './calendar.domain';
import { calendarEvent } from './calendar-event.schema';

export class CalendarEventRepository implements CalendarEventRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: CalendarEventRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async replaceEvents({ userId, calendarId, events }: EventReplacement): Promise<void> {
    const ownedByUser = eq(calendarEvent.userId, userId);
    const hasCalendarId = eq(calendarEvent.calendarId, calendarId);
    const isOnCalendar = and(ownedByUser, hasCalendarId);
    await this.transaction.delete(calendarEvent).where(isOnCalendar);

    if (events.length === 0) {
      return;
    }

    const rows = events.map(event => ({
      userId,
      calendarId,
      googleEventId: event.googleEventId,
      title: event.title,
      kind: event.kind,
      startsAt: event.kind === 'timed' ? new Date(event.startsAt) : null,
      endsAt: event.kind === 'timed' ? new Date(event.endsAt) : null,
      startDate: event.kind === 'allDay' ? event.startDate : null,
      endDate: event.kind === 'allDay' ? event.endDate : null,
    }));
    await this.transaction.insert(calendarEvent).values(rows);
  }

  async listEvents(userId: string): Promise<CalendarEvent[]> {
    const ownedByUser = eq(calendarEvent.userId, userId);
    const hasSameUser = eq(blocksCalendar.userId, calendarEvent.userId);
    const hasSameCalendar = eq(blocksCalendar.calendarId, calendarEvent.calendarId);
    const isOnCalendar = and(hasSameUser, hasSameCalendar);
    const isUntitled = eq(calendarEvent.title, '');
    const newestRead = sql`${desc(blocksCalendar.lastReadAt)} nulls last`;
    const rows = await this.transaction
      .selectDistinctOn([calendarEvent.googleEventId], {
        googleEventId: calendarEvent.googleEventId,
        title: calendarEvent.title,
        startsAt: calendarEvent.startsAt,
        endsAt: calendarEvent.endsAt,
        startDate: calendarEvent.startDate,
        endDate: calendarEvent.endDate,
      })
      .from(calendarEvent)
      .innerJoin(blocksCalendar, isOnCalendar)
      .where(ownedByUser)
      .orderBy(calendarEvent.googleEventId, isUntitled, newestRead, calendarEvent.calendarId);
    return rows.map(toCalendarEvent);
  }
}

function toCalendarEvent(row: {
  googleEventId: string;
  title: string;
  startsAt: Date | null;
  endsAt: Date | null;
  startDate: string | null;
  endDate: string | null;
}): CalendarEvent {
  const { googleEventId, title, startsAt, endsAt, startDate, endDate } = row;

  if (startDate !== null && endDate !== null) {
    return { kind: 'allDay', googleEventId, title, startDate, endDate };
  }

  if (startsAt === null || endsAt === null) {
    throw new Error('A stored calendar event has no start or end');
  }

  return {
    kind: 'timed',
    googleEventId,
    title,
    startsAt: startsAt.toISOString(),
    endsAt: endsAt.toISOString(),
  };
}
