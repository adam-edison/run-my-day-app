import { findSaveProblems } from './routine-nesting.helpers';
import type {
  Routine,
  RoutineEntryRequest,
  RoutineUpdateRefusal,
  SavedEntries,
  SavedRoutine,
  UpdateRoutineRequest,
} from './routine.domain';

export function findRoutineUpdateRefusals(
  request: UpdateRoutineRequest,
  saved: SavedEntries
): RoutineUpdateRefusal[] {
  const routine = saved.routinesById.get(request.id);

  if (routine === undefined) {
    return [{ rejection: 'notFound', message: null }];
  }

  if (routine.isArchived) {
    return [{ rejection: 'routineLocked', message: null }];
  }

  if (!request.entries.every(entry => hasSavedEntry(entry, saved))) {
    return [{ rejection: 'entryMissing', message: null }];
  }

  const entries = request.entries.map(entry => toEntryContent(entry, saved));
  const draft = { id: request.id, name: request.name, entries };
  const routines = toRoutines(saved);
  return findSaveProblems(draft, routines);
}

export function toRoutines(saved: SavedEntries): Routine[] {
  const routines = [...saved.routinesById.values()];
  return routines.map(routine => toRoutine(routine, saved));
}

export function toRoutine(routine: SavedRoutine, saved: SavedEntries): Routine {
  const entries = routine.entries.map(entry => ({ id: entry.id, ...toEntryContent(entry, saved) }));
  return { ...routine, entries };
}

function hasSavedEntry(entry: RoutineEntryRequest, { tasksById, routinesById }: SavedEntries) {
  return 'taskId' in entry ? tasksById.has(entry.taskId) : routinesById.has(entry.routineId);
}

function toEntryContent(entry: RoutineEntryRequest, saved: SavedEntries) {
  if ('taskId' in entry) {
    const task = saved.tasksById.get(entry.taskId);

    if (task === undefined) {
      throw new Error('A routine entry names a task that the signed-in user does not have');
    }

    return { task };
  }

  const routine = saved.routinesById.get(entry.routineId);

  if (routine === undefined) {
    throw new Error('A routine entry names a routine that the signed-in user does not have');
  }

  return { routine: toRoutine(routine, saved) };
}
