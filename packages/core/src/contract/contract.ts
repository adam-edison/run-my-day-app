import { activityLogContract } from './activity-log.contract';
import { announcementSettingsContract } from './announcement-settings.contract';
import { blockContract } from './block.contract';
import { calendarContract } from './calendar.contract';
import { dayAndTimeContract } from './day-and-time.contract';
import { defaultSoundContract } from './default-sound.contract';
import { deviceSyncContract } from './device-sync.contract';
import { healthContract } from './health.contract';
import { labelContract } from './label.contract';
import { ownSoundContract } from './own-sound.contract';
import { playlistContract } from './playlist.contract';
import { routineContract } from './routine.contract';
import { runningDeviceContract } from './running-device.contract';
import { signUpRulesContract } from './sign-up-rules.contract';
import { taskContract } from './task.contract';
import { taskCommentContract } from './task-comment.contract';
import { taskImageContract } from './task-image.contract';
import { taskViewContract } from './task-view.contract';
import { trackPlayContract } from './track-play.contract';

export type { HealthReport } from './health.domain';
export type { SignUpRules } from './sign-up-rules.contract';
export type { ChangedArea, ChangeSignal, DeviceCopy } from './device-sync.domain';
export { ALIVE_SIGNAL_MILLISECONDS, CLIENT_ID_HEADER } from './device-sync.domain';

export const RPC_PATH = '/rpc';

export const contract = {
  health: healthContract,
  signUpRules: signUpRulesContract,
  tasks: taskContract,
  taskComments: taskCommentContract,
  taskImages: taskImageContract,
  routines: routineContract,
  taskViews: taskViewContract,
  playlists: playlistContract,
  blocks: blockContract,
  trackPlays: trackPlayContract,
  labels: labelContract,
  activityLog: activityLogContract,
  runningDevice: runningDeviceContract,
  dayAndTime: dayAndTimeContract,
  announcementSettings: announcementSettingsContract,
  defaultSound: defaultSoundContract,
  ownSounds: ownSoundContract,
  deviceSync: deviceSyncContract,
  calendar: calendarContract,
};
