import { findSaveProblems } from './routine-nesting.helpers';
import type { TaskView } from '../task-view/task-view.domain';
import type {
  Routine,
  RoutineEntryRequest,
  RoutineUpdate,
  RoutineUpdateRefusal,
  SavedEntries,
  SavedEntryLists,
  SavedRoutine,
} from './routine.domain';

export function toSavedEntries<View extends TaskView>({
  tasks,
  routines,
  views,
}: SavedEntryLists<View>): SavedEntries<View> {
  const taskPairs = tasks.map(task => [task.id, task] as const);
  const routinePairs = routines.map(routine => [routine.id, routine] as const);
  const viewPairs = views.map(view => [view.id, view] as const);
  return {
    tasksById: new Map(taskPairs),
    routinesById: new Map(routinePairs),
    viewsById: new Map(viewPairs),
  };
}

export function findRoutineUpdateRefusals<View extends TaskView>(
  request: RoutineUpdate,
  saved: SavedEntries<View>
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

export function toRoutines<View extends TaskView>(saved: SavedEntries<View>): Routine<View>[] {
  const routines = [...saved.routinesById.values()];
  return routines.map(routine => toRoutine(routine, saved));
}

export function toRoutine<View extends TaskView>(
  routine: SavedRoutine,
  saved: SavedEntries<View>
): Routine<View> {
  const kept = routine.entries.filter(
    entry => !('taskViewId' in entry) || saved.viewsById.has(entry.taskViewId)
  );
  const entries = kept.map(entry => ({ id: entry.id, ...toEntryContent(entry, saved) }));
  return { ...routine, entries };
}

function hasSavedEntry<View extends TaskView>(
  entry: RoutineEntryRequest,
  { tasksById, routinesById, viewsById }: SavedEntries<View>
) {
  if ('taskViewId' in entry) {
    return viewsById.has(entry.taskViewId);
  }

  return 'taskId' in entry ? tasksById.has(entry.taskId) : routinesById.has(entry.routineId);
}

function toEntryContent<View extends TaskView>(
  entry: RoutineEntryRequest,
  saved: SavedEntries<View>
) {
  if ('taskViewId' in entry) {
    const view = saved.viewsById.get(entry.taskViewId);

    if (view === undefined) {
      throw new Error('A routine entry names a task view that the signed-in user does not have');
    }

    return { view };
  }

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
