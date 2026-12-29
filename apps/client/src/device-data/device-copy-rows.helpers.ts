import type { Routine, SavedRoutine } from '@run-my-day/core/routine';
import { type DeviceCopy, toKeptCopy } from '@run-my-day/core/sync';

import type { CopyArrival, DeviceTransaction, ServerCopy } from './device-data.domain';
import { deviceLoad } from './device-data.schema';
import { readLabels, writeLabels } from './device-label-rows.helpers';
import {
  readBlockRows,
  readPlaylistRows,
  readRoutineRows,
  readTaskRows,
  readTaskViewRows,
  writeBlocks,
  writeHistory,
  writePlaylists,
  writeRoutines,
  writeTasks,
  writeTaskViews,
} from './device-store-rows.helpers';
import { replaceTaskValues } from './device-task-values.helpers';

export function replaceDeviceCopy(
  transaction: DeviceTransaction,
  { copy, refusedItemIds, moment }: CopyArrival
): void {
  const server = toDeviceCopy(copy);
  const device = readDeviceCopy(transaction);
  const kept = toKeptCopy(server, device, refusedItemIds);
  writeDeviceCopy(transaction, kept);
  writeHistory(transaction, copy.history);
  const replacement = { before: device.tasks, after: kept.tasks };
  replaceTaskValues(transaction, replacement, moment);
  transaction.delete(deviceLoad).run();
  const loaded = { hasTaskViews: true, hasPlaylists: true, hasBlocks: true, hasLabels: true };
  const load = { id: 1, loadedAt: copy.loadedAt, ...loaded };
  transaction.insert(deviceLoad).values(load).run();
}

function toDeviceCopy(copy: ServerCopy): DeviceCopy {
  return { ...copy, routines: copy.routines.map(toSavedRoutine) };
}

function readDeviceCopy(transaction: DeviceTransaction): DeviceCopy {
  const taskRows = readTaskRows(transaction);
  const routineRows = readRoutineRows(transaction);
  const taskViewRows = readTaskViewRows(transaction);
  const playlistRows = readPlaylistRows(transaction);
  const blockRows = readBlockRows(transaction);
  return {
    tasks: taskRows.map(row => row.task),
    routines: routineRows.map(row => row.routine),
    taskViews: taskViewRows.map(row => row.taskView),
    playlists: playlistRows.map(row => row.playlist),
    blocks: blockRows.map(row => row.block),
    labels: readLabels(transaction),
  };
}

function writeDeviceCopy(transaction: DeviceTransaction, copy: DeviceCopy): void {
  writeTasks(transaction, copy.tasks);
  writeRoutines(transaction, copy.routines);
  writeTaskViews(transaction, copy.taskViews);
  writePlaylists(transaction, copy.playlists);
  writeBlocks(transaction, copy.blocks);
  writeLabels(transaction, copy.labels);
}

function toSavedRoutine({ entries, ...routine }: Routine): SavedRoutine {
  const savedEntries = entries.map(entry =>
    'task' in entry
      ? { id: entry.id, taskId: entry.task.id }
      : { id: entry.id, routineId: entry.routine.id }
  );
  return { ...routine, entries: savedEntries };
}
