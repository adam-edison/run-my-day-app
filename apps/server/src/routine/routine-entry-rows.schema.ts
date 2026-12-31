import type { RoutineEntryRequest, SavedRoutineEntry } from '@run-my-day/core/routine';

import type { routineEntry } from './routine-entry.schema';

export function toEntryColumns(entry: RoutineEntryRequest) {
  const noItem = { taskId: null, innerRoutineId: null, taskViewId: null };

  if ('taskViewId' in entry) {
    return { ...noItem, taskViewId: entry.taskViewId };
  }

  return 'taskId' in entry
    ? { ...noItem, taskId: entry.taskId }
    : { ...noItem, innerRoutineId: entry.routineId };
}

export function toSavedEntry({
  id,
  taskId,
  innerRoutineId,
  taskViewId,
}: Pick<
  typeof routineEntry.$inferSelect,
  'id' | 'taskId' | 'innerRoutineId' | 'taskViewId'
>): SavedRoutineEntry {
  if (taskId !== null) {
    return { id, taskId };
  }

  if (innerRoutineId !== null) {
    return { id, routineId: innerRoutineId };
  }

  if (taskViewId !== null) {
    return { id, taskViewId };
  }

  throw new Error('PostgreSQL returned a routine entry with no task, routine, or task view');
}
