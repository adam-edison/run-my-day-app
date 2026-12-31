import type { DayAndTimeHistory } from '@run-my-day/core/day-and-time';
import { restartCompletedTask, type Task, toCompletionRecord } from '@run-my-day/core/task';

export const history: DayAndTimeHistory = [
  {
    effectiveFrom: '2026-01-01T00:00:00.000Z',
    dayStartsAt: '04:00',
    timeZoneMode: 'fixed',
    timeZone: 'America/New_York',
    firstDayOfWeek: 'monday',
  },
];

export function toSavedProgress(
  task: Task,
  { steps, status }: Pick<Task, 'steps' | 'status'>,
  now: string
): Task {
  const record = toCompletionRecord(task, status, now);
  const completed = { ...task, steps, status, ...record };
  return restartCompletedTask({ before: task, completed }, { history, now });
}
