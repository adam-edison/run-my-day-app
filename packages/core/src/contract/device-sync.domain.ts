import { z } from 'zod';

import { announcementSettingsSchema } from '../announcement/announcement-settings.domain';
import { defaultSoundSettingsSchema } from '../announcement/default-sound.domain';
import { blockListSchema } from '../block/block.domain';
import { dayAndTimeHistorySchema } from '../day-and-time/day-and-time.domain';
import { labelListSchema } from '../label/label.domain';
import { ownSoundListSchema } from '../own-sound/own-sound.domain';
import { playlistListSchema } from '../playlist/playlist.domain';
import { routineListSchema } from '../routine/routine.domain';
import { runningDeviceSchema } from '../running-device/running-device.domain';
import { lastTaskRunListSchema } from '../skipped-task/skipped-task.domain';
import { taskViewListSchema } from '../task-view/task-view.domain';
import { taskListSchema } from '../task/task.domain';
import { playedTrackListSchema } from '../track-play/track-play.domain';

export const CLIENT_ID_HEADER = 'X-Client-Id';

export const ALIVE_SIGNAL_MILLISECONDS = 15_000;

const changedAreaSchema = z.enum(['copy', 'comments', 'calendar', 'runs']);

export const changeSignalSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('alive') }),
  z.strictObject({ type: z.literal('changed'), area: changedAreaSchema }),
]);

export const deviceCopySchema = z.strictObject({
  tasks: taskListSchema,
  routines: routineListSchema,
  taskViews: taskViewListSchema,
  playlists: playlistListSchema,
  blocks: blockListSchema,
  playedTracks: playedTrackListSchema,
  lastTaskRuns: lastTaskRunListSchema,
  labels: labelListSchema,
  ownSounds: ownSoundListSchema,
  history: dayAndTimeHistorySchema,
  announcementSettings: announcementSettingsSchema,
  defaultSound: defaultSoundSettingsSchema,
  runningDevice: runningDeviceSchema.nullable(),
});

export type ChangedArea = z.infer<typeof changedAreaSchema>;

export type ChangeSignal = z.infer<typeof changeSignalSchema>;

export type DeviceCopy = z.infer<typeof deviceCopySchema>;
