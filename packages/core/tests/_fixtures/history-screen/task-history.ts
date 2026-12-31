import type { ActivityEvent } from '../../../src/activity-log/activity-log';
import { toHistoryDays } from '../../../src/history-screen/history-screen';
import type { Task } from '../../../src/task/task';

export function toTaskHistoryEntries(task: Task, events: ActivityEvent[], search = '') {
  const days = toHistoryDays({
    events,
    routines: [],
    tasks: [task],
    dayAndTimeHistory: [],
    deviceTimeZone: 'UTC',
    now: '2026-12-18T12:00:00.000Z',
    filter: { search, kind: 'all', range: 'allTime' },
  });
  return days.flatMap(day => day.entries);
}
