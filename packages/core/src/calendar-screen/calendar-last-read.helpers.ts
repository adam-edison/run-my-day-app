import type {
  BlocksCalendar,
  BlocksCalendarRead,
  CalendarStatus,
} from '../calendar/calendar.domain';

export function toStatusWithLastReads(
  status: CalendarStatus,
  reads: BlocksCalendarRead[]
): CalendarStatus {
  if (status.state !== 'connected') {
    return status;
  }

  const blocksCalendars = status.blocksCalendars.map(calendar => toLastRead(calendar, reads));
  return { ...status, blocksCalendars };
}

function toLastRead(calendar: BlocksCalendar, reads: BlocksCalendarRead[]): BlocksCalendar {
  const lastReadAt = reads.find(read => read.id === calendar.id)?.lastReadAt ?? null;

  if (lastReadAt === null) {
    return calendar;
  }

  const isNewer = calendar.lastReadAt === null || lastReadAt > calendar.lastReadAt;
  return isNewer ? { ...calendar, lastReadAt } : calendar;
}
