import type { Routine, SavedRoutine } from '@run-my-day/core/routine';
import type { DeviceCopy } from '@run-my-day/core/sync';

import type { DeviceTransaction, ServerCopy } from './device-data.domain';
import { readLabels, writeLabels } from './device-label-rows.helpers';
import { readPlayedTracks, writePlayedTracks } from './device-played-track-rows.helpers';
import {
  readPlaylistRows,
  readRoutineRows,
  readTaskRows,
  readTaskViewRows,
  replaceTasks,
  writePlaylists,
  writeRoutines,
  writeTaskViews,
} from './device-store-rows.helpers';

export function toDeviceCopy(copy: ServerCopy): DeviceCopy {
  return { ...copy, routines: copy.routines.map(toSavedRoutine) };
}

export function readDeviceCopy(transaction: DeviceTransaction): DeviceCopy {
  const taskRows = readTaskRows(transaction);
  const routineRows = readRoutineRows(transaction);
  const taskViewRows = readTaskViewRows(transaction);
  const playlistRows = readPlaylistRows(transaction);
  return {
    tasks: taskRows.map(row => row.task),
    routines: routineRows.map(row => row.routine),
    taskViews: taskViewRows.map(row => row.taskView),
    playlists: playlistRows.map(row => row.playlist),
    playedTracks: readPlayedTracks(transaction),
    labels: readLabels(transaction),
  };
}

export function replaceDeviceCopy(
  transaction: DeviceTransaction,
  before: DeviceCopy,
  after: DeviceCopy
): void {
  replaceTasks(transaction, { before: before.tasks, after: after.tasks });

  if (!isSameContent(before.routines, after.routines)) {
    writeRoutines(transaction, after.routines);
  }

  if (!isSameContent(before.taskViews, after.taskViews)) {
    writeTaskViews(transaction, after.taskViews);
  }

  if (!isSameContent(before.playlists, after.playlists)) {
    writePlaylists(transaction, after.playlists);
  }

  if (!isSameContent(before.playedTracks, after.playedTracks)) {
    writePlayedTracks(transaction, after.playedTracks);
  }

  if (!isSameContent(before.labels, after.labels)) {
    writeLabels(transaction, after.labels);
  }
}

function isSameContent(before: unknown[], after: unknown[]): boolean {
  return JSON.stringify(before) === JSON.stringify(after);
}

function toSavedRoutine({ entries, ...routine }: Routine): SavedRoutine {
  const savedEntries = entries.map(entry =>
    'task' in entry
      ? { id: entry.id, taskId: entry.task.id }
      : { id: entry.id, routineId: entry.routine.id }
  );
  return { ...routine, entries: savedEntries };
}
