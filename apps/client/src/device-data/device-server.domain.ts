import type { DeviceCopy } from '@run-my-day/core/contract';
import type { DayAndTimeApiInterface } from '@run-my-day/core/day-and-time-screen';
import type { NextDateRequest, UndoCompletionRequest } from '@run-my-day/core/task';
import type {
  RestoreProgressResult,
  RunStepApiInterface,
  TaskEditorApiInterface,
} from '@run-my-day/core/task-editor';
import type { MoveToNextDateResult } from '@run-my-day/core/task-menu';
import type { TaskApiInterface } from '@run-my-day/core/task-screen';

import type { AnnouncementSettingsServerInterface } from '../announcement/announcement-settings.domain';
import type { DefaultSoundServerInterface } from '../announcement/default-sound.domain';
import type { BlockServerInterface } from '../block/block.domain';
import type { LabelServerInterface } from '../label/label.domain';
import type { TrackPlayServerInterface } from '../music-library/track-play.domain';
import type { OwnSoundServerInterface } from '../own-sound/own-sound.domain';
import type { PlaylistServerInterface } from '../playlist/playlist.domain';
import type { RoutineServerInterface } from '../routine/routine.domain';
import type { RunLogServerInterface } from '../routine-run/run-log.domain';
import type { RunningDeviceServerInterface } from '../routine-run/running-device.domain';
import type { TaskViewServerInterface } from '../task-view/task-view.domain';

interface TaskServerInterface
  extends TaskApiInterface, RunStepApiInterface, Omit<TaskEditorApiInterface, 'undoCompletion'> {
  moveToNextDate(request: NextDateRequest, signal: AbortSignal): Promise<MoveToNextDateResult>;
  undoCompletion(
    request: UndoCompletionRequest,
    signal: AbortSignal
  ): Promise<RestoreProgressResult>;
}

export interface DeviceCopyApiInterface {
  readCopy(signal: AbortSignal): Promise<DeviceCopy>;
}

export interface DeviceServerApis {
  deviceCopyApi: DeviceCopyApiInterface;
  taskApi: TaskServerInterface;
  routineApi: RoutineServerInterface;
  taskViewApi: TaskViewServerInterface;
  playlistApi: PlaylistServerInterface;
  trackPlayApi: TrackPlayServerInterface;
  blockApi: BlockServerInterface;
  labelApi: LabelServerInterface;
  dayAndTimeApi: DayAndTimeApiInterface;
  announcementSettingsApi: AnnouncementSettingsServerInterface;
  defaultSoundApi: DefaultSoundServerInterface;
  ownSoundApi: OwnSoundServerInterface;
  runLogApi: RunLogServerInterface;
  runningDeviceApi: RunningDeviceServerInterface;
}
