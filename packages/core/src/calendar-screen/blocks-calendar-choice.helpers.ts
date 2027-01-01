import type { CalendarStatus } from '../calendar/calendar.domain';
import type { CalendarScreenContext, ChooseBlocksCalendarsResult } from './calendar-screen.domain';

export function toBlocksCalendarIds(status: CalendarStatus | null): string[] {
  return status?.state === 'connected' ? status.blocksCalendars.map(({ id }) => id) : [];
}

export function toToggledIds(ids: string[], calendarId: string): string[] {
  return ids.includes(calendarId) ? ids.filter(id => id !== calendarId) : [...ids, calendarId];
}

export function toSavedChoice(result: ChooseBlocksCalendarsResult): Partial<CalendarScreenContext> {
  return result.type === 'chosen' ? { status: result.status, blocksCalendarReads: [] } : {};
}

export function hasSameIds(ids: string[], otherIds: string[]): boolean {
  return ids.length === otherIds.length && ids.every(id => otherIds.includes(id));
}
