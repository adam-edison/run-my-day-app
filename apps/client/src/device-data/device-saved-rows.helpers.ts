import type { Block } from '@run-my-day/core/block';
import type { Playlist } from '@run-my-day/core/playlist';
import { type RoutineRunStart, type SavedRoutine, withRunStart } from '@run-my-day/core/routine';
import type { Task } from '@run-my-day/core/task';
import type { TaskView } from '@run-my-day/core/task-view';
import { eq } from 'drizzle-orm';

import type { DeviceTransaction } from './device-data.domain';
import {
  deviceBlock,
  devicePlaylist,
  deviceRoutine,
  deviceTask,
  deviceTaskView,
} from './device-data.schema';
import { readRoutineRows, toNextPosition } from './device-store-rows.helpers';

export function saveTaskRow(transaction: DeviceTransaction, task: Task): void {
  const position = toNextPosition(transaction, deviceTask);
  const values = { id: task.id, position, task };
  const update = { set: { task }, target: deviceTask.id };
  transaction.insert(deviceTask).values(values).onConflictDoUpdate(update).run();
}

export function saveRoutineRow(transaction: DeviceTransaction, routine: SavedRoutine): void {
  const position = toNextPosition(transaction, deviceRoutine);
  const values = { id: routine.id, position, routine };
  const update = { set: { routine }, target: deviceRoutine.id };
  transaction.insert(deviceRoutine).values(values).onConflictDoUpdate(update).run();
}

export function saveRunStartRow(transaction: DeviceTransaction, runStart: RoutineRunStart): void {
  const matchesRoutine = eq(deviceRoutine.id, runStart.routineId);
  const row = transaction.select().from(deviceRoutine).where(matchesRoutine).get();

  if (row !== undefined) {
    const routine = withRunStart(row.routine, runStart);
    transaction.update(deviceRoutine).set({ routine }).where(matchesRoutine).run();
  }
}

export function saveTaskViewRow(transaction: DeviceTransaction, taskView: TaskView): void {
  const position = toNextPosition(transaction, deviceTaskView);
  const values = { id: taskView.id, position, taskView };
  const update = { set: { taskView }, target: deviceTaskView.id };
  transaction.insert(deviceTaskView).values(values).onConflictDoUpdate(update).run();
}

export function deleteTaskViewRow(transaction: DeviceTransaction, id: string): void {
  const matchesTaskView = eq(deviceTaskView.id, id);
  transaction.delete(deviceTaskView).where(matchesTaskView).run();
  readRoutineRows(transaction).forEach(({ routine }) => {
    const entries = routine.entries.filter(
      entry => !('taskViewId' in entry && entry.taskViewId === id)
    );

    if (entries.length < routine.entries.length) {
      saveRoutineRow(transaction, { ...routine, entries });
    }
  });
}

export function saveBlockRow(transaction: DeviceTransaction, block: Block): void {
  const position = toNextPosition(transaction, deviceBlock);
  const values = { id: block.id, position, block };
  const update = { set: { block }, target: deviceBlock.id };
  transaction.insert(deviceBlock).values(values).onConflictDoUpdate(update).run();
}

export function savePlaylistRow(transaction: DeviceTransaction, playlist: Playlist): void {
  const position = toNextPosition(transaction, devicePlaylist);
  const values = { id: playlist.id, position, playlist };
  const update = { set: { playlist }, target: devicePlaylist.id };
  transaction.insert(devicePlaylist).values(values).onConflictDoUpdate(update).run();
}
