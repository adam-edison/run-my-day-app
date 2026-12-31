import type { SavedRoutineEntry } from '@run-my-day/core/routine';

import { toRoutineMusic } from '../music-setting/music-setting.schema';
import type { StoredRoutine } from './routine.domain';
import { routineEntry } from './routine-entry.schema';
import { routine } from './routine.schema';

export const routineColumns = {
  id: routine.id,
  createdAt: routine.createdAt,
  name: routine.name,
  announcesStart: routine.announcesStart,
  announcesEnd: routine.announcesEnd,
  musicType: routine.musicType,
  musicPlaylistId: routine.musicPlaylistId,
  isArchived: routine.isArchived,
};

export const entryColumns = {
  id: routineEntry.id,
  routineId: routineEntry.routineId,
  position: routineEntry.position,
  taskId: routineEntry.taskId,
  innerRoutineId: routineEntry.innerRoutineId,
};

export function toSavedEntry({
  id,
  taskId,
  innerRoutineId,
}: Pick<typeof routineEntry.$inferSelect, keyof typeof entryColumns>): SavedRoutineEntry {
  if (taskId !== null) {
    return { id, taskId };
  }

  if (innerRoutineId !== null) {
    return { id, routineId: innerRoutineId };
  }

  throw new Error('PostgreSQL returned a routine entry with neither a task nor a routine');
}

export function toSavedRoutine(
  {
    createdAt,
    musicType,
    musicPlaylistId,
    ...fields
  }: Pick<typeof routine.$inferSelect, keyof typeof routineColumns>,
  entries: SavedRoutineEntry[]
): StoredRoutine {
  const music = toRoutineMusic({ musicType, musicPlaylistId });
  return { ...fields, ...music, createdAt: createdAt.toISOString(), entries };
}
