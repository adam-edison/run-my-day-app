import type { CalendarStatus } from '../calendar/calendar.domain';
import type { ConnectionStatus, ReadAheadDraft } from './calendar-screen.domain';

export const emptyReadAheadDraft: ReadAheadDraft = { text: '', problem: null };

export function hasConnection(status: CalendarStatus): status is ConnectionStatus {
  return 'daysAhead' in status;
}

export function toReadAheadDraft(status: CalendarStatus | null): ReadAheadDraft {
  const isKnown = status !== null && hasConnection(status);
  return isKnown ? { text: String(status.daysAhead), problem: null } : emptyReadAheadDraft;
}

export function toStatusWithDaysAhead(status: CalendarStatus, daysAhead: number): CalendarStatus {
  return hasConnection(status) ? { ...status, daysAhead } : status;
}
