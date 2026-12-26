import type { Routine, SavedEntries } from '@run-my-day/core/routine';
import type { Task } from '@run-my-day/core/task';

export function toSavedEntries(tasks: Task[], routines: Routine[]): SavedEntries {
  const taskPairs = tasks.map(task => [task.id, task] as const);
  const routinePairs = routines.map(routine => [routine.id, toSavedRoutine(routine)] as const);
  return { tasksById: new Map(taskPairs), routinesById: new Map(routinePairs) };
}

function toSavedRoutine(routine: Routine) {
  const entries = routine.entries.map(entry =>
    'task' in entry
      ? { id: entry.id, taskId: entry.task.id }
      : { id: entry.id, routineId: entry.routine.id }
  );
  return { ...routine, entries };
}
