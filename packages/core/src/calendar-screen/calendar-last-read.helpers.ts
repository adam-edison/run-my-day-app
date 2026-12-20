import type { CalendarStatus } from '../calendar/calendar.domain';

export function toStatusWithLastRead(
  status: CalendarStatus,
  lastReadAt: string | null
): CalendarStatus {
  if (status.state !== 'connected' || status.blocksCalendar === null || lastReadAt === null) {
    return status;
  }

  const isNewer = status.lastReadAt === null || lastReadAt > status.lastReadAt;
  return isNewer ? { ...status, lastReadAt } : status;
}
