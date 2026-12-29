import type {
  Routine,
  RoutineView,
  SavedEntries,
  SavedRoutineEntry,
} from '@run-my-day/core/routine';
import type { Task } from '@run-my-day/core/task';

export function toSavedEntries(
  tasks: Task[],
  routines: Routine[],
  views: RoutineView[]
): SavedEntries {
  const taskPairs = tasks.map(task => [task.id, task] as const);
  const routinePairs = routines.map(routine => [routine.id, toSavedRoutine(routine)] as const);
  const viewPairs = views.map(view => [view.id, view] as const);
  return {
    tasksById: new Map(taskPairs),
    routinesById: new Map(routinePairs),
    viewsById: new Map(viewPairs),
  };
}

function toSavedRoutine(routine: Routine) {
  return { ...routine, entries: routine.entries.map(toSavedEntry) };
}

function toSavedEntry(entry: Routine['entries'][number]): SavedRoutineEntry {
  if ('task' in entry) {
    return { id: entry.id, taskId: entry.task.id };
  }

  return 'view' in entry
    ? { id: entry.id, taskViewId: entry.view.id }
    : { id: entry.id, routineId: entry.routine.id };
}
