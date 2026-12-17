import type { ActivityEvent } from '../../../src/activity-log/activity-log';
import { type HistoryKindFilter, toHistoryDays } from '../../../src/history-screen/history-screen';
import type { Task } from '../../../src/task/task';

const dayAndTimeHistory = [
  {
    effectiveFrom: '2026-01-01T00:00:00.000Z',
    dayStartsAt: '04:00',
    timeZoneMode: 'fixed' as const,
    timeZone: 'UTC',
    firstDayOfWeek: 'monday' as const,
  },
];

interface RunHistoryInput {
  events: ActivityEvent[];
  tasks: Task[];
  kind: HistoryKindFilter;
  search: string;
}

export function toRunHistoryRows({ events, tasks, kind, search }: RunHistoryInput) {
  const days = toHistoryDays({
    events,
    tasks,
    dayAndTimeHistory,
    deviceTimeZone: 'UTC',
    now: '2026-03-03T12:00:00.000Z',
    filter: { search, kind, range: 'allTime' },
  });
  return days.flatMap(day =>
    day.entries.map(({ time, title, kind: rowKind, routineName, change }) => [
      time,
      title,
      rowKind,
      routineName,
      change,
    ])
  );
}
