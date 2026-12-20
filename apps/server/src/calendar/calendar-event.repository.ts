import { eq } from 'drizzle-orm';

import type { CalendarEvent } from '@run-my-day/core/calendar';

import type { DatabaseTransaction } from '../database/database.domain';
import type {
  CalendarEventRepositoryInput,
  CalendarEventRepositoryInterface,
} from './calendar.domain';
import { calendarEvent } from './calendar-event.schema';

export class CalendarEventRepository implements CalendarEventRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: CalendarEventRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async replaceEvents(userId: string, events: CalendarEvent[]): Promise<void> {
    await this.deleteEvents(userId);
    if (events.length === 0) {
      return;
    }

    const rows = events.map(event => ({
      userId,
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
    const rows = await this.transaction
      .select({
        googleEventId: calendarEvent.googleEventId,
        title: calendarEvent.title,
        startsAt: calendarEvent.startsAt,
        endsAt: calendarEvent.endsAt,
        startDate: calendarEvent.startDate,
        endDate: calendarEvent.endDate,
      })
      .from(calendarEvent)
      .where(ownedByUser);
    return rows.map(toCalendarEvent);
  }

  async deleteEvents(userId: string): Promise<void> {
    const ownedByUser = eq(calendarEvent.userId, userId);
    const deletion = this.transaction.delete(calendarEvent);
    await deletion.where(ownedByUser);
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
