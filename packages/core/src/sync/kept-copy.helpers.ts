import { findRoutineUpdateRefusals } from '../routine/routine-entries.helpers';
import type { SavedEntries, SavedRoutine } from '../routine/routine.domain';
import type { TaskView } from '../task-view/task-view.domain';
import type { DeviceCopy } from './device-changes.domain';
import { withRefusedItemsKept } from './refused-entries.helpers';

export function toKeptCopy(
  server: DeviceCopy,
  device: DeviceCopy,
  refusedItemIds: string[]
): DeviceCopy {
  const tasks = withRefusedItemsKept(server.tasks, device.tasks, refusedItemIds);
  const serverEntries = toSavedEntries(server);
  const fittingRoutineIds = device.routines
    .filter(routine => refusedItemIds.includes(routine.id))
    .filter(routine => isFittingRoutine(routine, serverEntries))
    .map(routine => routine.id);
  const routines = withRefusedItemsKept(server.routines, device.routines, fittingRoutineIds);
  const taskViews = withRefusedItemsKept(server.taskViews, device.taskViews, refusedItemIds);
  const playlists = withRefusedItemsKept(server.playlists, device.playlists, refusedItemIds);
  return { tasks, routines, taskViews, playlists, labels: server.labels };
}

function isFittingRoutine(routine: SavedRoutine, serverEntries: SavedEntries<TaskView>): boolean {
  const entries = routine.entries.map(({ id: _entryId, ...entry }) => entry);
  const request = { id: routine.id, name: routine.name, entries };
  const isOnServer = serverEntries.routinesById.has(routine.id);
  const refusals = isOnServer ? findRoutineUpdateRefusals(request, serverEntries) : [];
  return refusals.length === 0;
}

function toSavedEntries({ tasks, routines, taskViews }: DeviceCopy): SavedEntries<TaskView> {
  const taskPairs = tasks.map(task => [task.id, task] as const);
  const routinePairs = routines.map(routine => [routine.id, routine] as const);
  const viewPairs = taskViews.map(view => [view.id, view] as const);
  return {
    tasksById: new Map(taskPairs),
    routinesById: new Map(routinePairs),
    viewsById: new Map(viewPairs),
  };
}
