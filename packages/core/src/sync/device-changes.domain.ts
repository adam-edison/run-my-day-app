import type { Block, BlockRefusal } from '../block/block.domain';
import type { DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import type { Label } from '../label/label.domain';
import type { Playlist, PlaylistRejection } from '../playlist/playlist.domain';
import type { Routine, SavedRoutine } from '../routine/routine.domain';
import type { RoutineEditorRejection } from '../routine-editor/routine-editor.domain';
import type { TaskEditorRejection } from '../task-editor/task-editor-api.domain';
import type { CreateTaskRequest } from '../task/task-create.domain';
import type { Task } from '../task/task.domain';
import type { TaskView } from '../task-view/task-view.domain';
import type { PlayedTrack } from '../track-play/track-play.domain';

export interface ProgressMoment {
  history: DayAndTimeVersion[];
  now: string;
}

export interface DeviceMoment extends ProgressMoment {
  routines: Routine[];
}

export interface NewDeviceTask {
  request: CreateTaskRequest & { operationId: string; stepId: string };
  createdAt: string;
}

export type DeviceTaskChange =
  { type: 'changed'; task: Task } | { type: 'rejected'; rejection: TaskEditorRejection };

export type DeviceTaskSave = DeviceTaskChange | { type: 'routinesTooLong'; routineNames: string[] };

export type DeviceRoutineChange =
  | { type: 'changed'; routine: SavedRoutine }
  | { type: 'rejected'; rejection: RoutineEditorRejection };

export type DevicePlaylistChange =
  { type: 'changed'; playlist: Playlist } | { type: 'rejected'; rejection: PlaylistRejection };

export type DeviceBlockChange =
  | { type: 'changed'; block: Block }
  | { type: 'rejected'; refusal: BlockRefusal | { rejection: 'invalidBlock' } };

export interface DeviceCopy {
  tasks: Task[];
  routines: SavedRoutine[];
  taskViews: TaskView[];
  playlists: Playlist[];
  blocks: Block[];
  playedTracks: PlayedTrack[];
  labels: Label[];
}
