import type { SavedRoutine, SavedRoutineEntry, SentRoutine } from '@run-my-day/core/routine';
import { type DeviceCopy, toKeptCopy } from '@run-my-day/core/sync';

import type { CopyArrival, DeviceTransaction, ServerCopy } from './device-data.domain';
import { writeAnnouncementSettings } from './device-announcement-settings-rows.helpers';
import { readBlockRows, writeBlocks } from './device-block-rows.helpers';
import { writeDefaultSoundSettings } from './device-default-sound-rows.helpers';
import { readLabels, writeLabels } from './device-label-rows.helpers';
import { writeLastTaskRuns } from './device-last-task-run-rows.helpers';
import { writeLoad } from './device-load-rows.helpers';
import { readOwnSounds, writeOwnSounds } from './device-own-sound-rows.helpers';
import { readPlayedTracks, writePlayedTracks } from './device-played-track-rows.helpers';
import {
  readPlaylistRows,
  readRoutineRows,
  readTaskRows,
  readTaskViewRows,
  replaceTasks,
  writeHistory,
  writePlaylists,
  writeRoutines,
  writeTaskViews,
} from './device-store-rows.helpers';
import { replaceTaskValues } from './device-task-values.helpers';

export function toSavedRoutine({ entries, ...routine }: SentRoutine): SavedRoutine {
  return { ...routine, entries: entries.map(toSavedEntry) };
}

export function replaceDeviceCopy(
  transaction: DeviceTransaction,
  { copy, refusedItemIds, moment }: CopyArrival
): void {
  const server = toDeviceCopy(copy);
  const device = readDeviceCopy(transaction);
  const kept = toKeptCopy(server, device, refusedItemIds);
  writeDeviceCopy(transaction, device, kept);
  writeHistory(transaction, copy.history);
  writeLastTaskRuns(transaction, copy.lastTaskRuns);
  writeAnnouncementSettings(transaction, copy.announcementSettings);
  writeDefaultSoundSettings(transaction, copy.defaultSound);
  const replacement = { before: device.tasks, after: kept.tasks };
  replaceTaskValues(transaction, replacement, moment);
  writeLoad(transaction, copy.loadedAt);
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
    playedTracks: readPlayedTracks(transaction),
    labels: readLabels(transaction),
    ownSounds: readOwnSounds(transaction),
  };
}

function writeDeviceCopy(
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

  if (!isSameContent(before.blocks, after.blocks)) {
    writeBlocks(transaction, after.blocks);
  }

  if (!isSameContent(before.playedTracks, after.playedTracks)) {
    writePlayedTracks(transaction, after.playedTracks);
  }

  if (!isSameContent(before.labels, after.labels)) {
    writeLabels(transaction, after.labels);
  }

  if (!isSameContent(before.ownSounds, after.ownSounds)) {
    writeOwnSounds(transaction, after.ownSounds);
  }
}

function isSameContent(before: unknown[], after: unknown[]): boolean {
  return JSON.stringify(before) === JSON.stringify(after);
}

function toSavedEntry(entry: SentRoutine['entries'][number]): SavedRoutineEntry {
  if ('task' in entry) {
    return { id: entry.id, taskId: entry.task.id };
  }

  return 'view' in entry
    ? { id: entry.id, taskViewId: entry.view.id }
    : { id: entry.id, routineId: entry.routine.id };
}
