import type { ActivityEvent } from '../../../src/activity-log/activity-log';
import { type HistoryKindFilter, toHistoryDays } from '../../../src/history-screen/history-screen';

export function toHistoryEntryRows(events: ActivityEvent[], kind: HistoryKindFilter) {
  const days = toHistoryDays({
    events,
    tasks: [],
    routines: [],
    dayAndTimeHistory: [
      {
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'fixed',
        timeZone: 'UTC',
        firstDayOfWeek: 'monday',
      },
    ],
    deviceTimeZone: 'UTC',
    now: '2026-12-12T12:00:00.000Z',
    filter: { search: '', kind, range: 'allTime' },
  });
  return days.flatMap(day =>
    day.entries.map(({ title, kind: entryKind, change }) => [title, entryKind, change])
  );
}
