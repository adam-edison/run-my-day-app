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
  announcementMusic: routine.announcementMusic,
  loweredMusicPercent: routine.loweredMusicPercent,
  rewindsMusic: routine.rewindsMusic,
  isArchived: routine.isArchived,
};

export const entryColumns = {
  id: routineEntry.id,
  routineId: routineEntry.routineId,
  position: routineEntry.position,
  taskId: routineEntry.taskId,
  innerRoutineId: routineEntry.innerRoutineId,
  taskViewId: routineEntry.taskViewId,
};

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
