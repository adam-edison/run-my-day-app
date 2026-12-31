import type { SavedRoutine, UpdateRoutineRequest } from '../../../src/routine/routine';
import { applyRoutineSave } from '../../../src/sync/routine-device-changes.helpers';
import type { Task } from '../../../src/task/task';

export function saveRoutineOnServer(
  routine: SavedRoutine,
  tasks: Task[],
  change: Omit<UpdateRoutineRequest, 'id'>
): SavedRoutine {
  const saved = {
    tasksById: new Map(tasks.map(task => [task.id, task])),
    routinesById: new Map([[routine.id, routine]]),
    viewsById: new Map(),
  };
  const request = { id: routine.id, ...change };
  const result = applyRoutineSave(request, saved, () => crypto.randomUUID());

  if (result.type !== 'changed') {
    throw new Error(`Expected a changed routine instead of ${JSON.stringify(result)}`);
  }

  return result.routine;
}
