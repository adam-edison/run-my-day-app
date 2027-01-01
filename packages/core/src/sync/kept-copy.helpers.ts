import { withKnownViews } from '../block/block-list.helpers';
import { findRoutineUpdateRefusals, toSavedEntries } from '../routine/routine-entries.helpers';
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
  const serverEntries = toSavedEntries({ ...server, views: server.taskViews });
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
  const { playedTracks, labels, ownSounds } = server;
  return { tasks, routines, taskViews, playlists, playedTracks, blocks, labels, ownSounds };
}

function isFittingRoutine(routine: SavedRoutine, serverEntries: SavedEntries<TaskView>): boolean {
  const entries = routine.entries.map(({ id: _entryId, ...entry }) => entry);
  const request = { id: routine.id, name: routine.name, entries };
  const isOnServer = serverEntries.routinesById.has(routine.id);
  const refusals = isOnServer ? findRoutineUpdateRefusals(request, serverEntries) : [];
  return refusals.length === 0;
}
