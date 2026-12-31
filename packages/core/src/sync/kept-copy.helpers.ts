import { withKnownViews } from '../block/block-list.helpers';
import { findRoutineUpdateRefusals } from '../routine/routine-entries.helpers';
import type { SavedEntries, SavedRoutine } from '../routine/routine.domain';
import type { Task } from '../task/task.domain';
import type { DeviceCopy } from './device-changes.domain';
import { withRefusedItemsKept } from './refused-entries.helpers';

export function toKeptCopy(
  server: DeviceCopy,
  device: DeviceCopy,
  refusedItemIds: string[]
): DeviceCopy {
  const tasks = withRefusedItemsKept(server.tasks, device.tasks, refusedItemIds);
  const serverEntries = toSavedEntries(server.tasks, server.routines);
  const fittingRoutineIds = device.routines
    .filter(routine => refusedItemIds.includes(routine.id))
    .filter(routine => isFittingRoutine(routine, serverEntries))
    .map(routine => routine.id);
  const routines = withRefusedItemsKept(server.routines, device.routines, fittingRoutineIds);
  const taskViews = withRefusedItemsKept(server.taskViews, device.taskViews, refusedItemIds);
  const playlists = withRefusedItemsKept(server.playlists, device.playlists, refusedItemIds);
  const keptBlocks = withRefusedItemsKept(server.blocks, device.blocks, refusedItemIds);
  const viewIds = taskViews.map(view => view.id);
  const blocks = keptBlocks.map(block => withKnownViews(block, viewIds));
  const { playedTracks, labels } = server;
  return { tasks, routines, taskViews, playlists, playedTracks, blocks, labels };
}

function isFittingRoutine(routine: SavedRoutine, serverEntries: SavedEntries): boolean {
  const entries = routine.entries.map(({ id: _entryId, ...entry }) => entry);
  const request = { id: routine.id, name: routine.name, entries };
  const isOnServer = serverEntries.routinesById.has(routine.id);
  const refusals = isOnServer ? findRoutineUpdateRefusals(request, serverEntries) : [];
  return refusals.length === 0;
}

function toSavedEntries(tasks: Task[], routines: SavedRoutine[]): SavedEntries {
  const taskPairs = tasks.map(task => [task.id, task] as const);
  const routinePairs = routines.map(routine => [routine.id, routine] as const);
  return { tasksById: new Map(taskPairs), routinesById: new Map(routinePairs) };
}
