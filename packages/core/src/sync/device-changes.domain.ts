import type { DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import type { SavedRoutine } from '../routine/routine.domain';
import type { RoutineEditorRejection } from '../routine-editor/routine-editor.domain';
import type { TaskEditorRejection } from '../task-editor/task-editor.domain';
import type { CreateTaskRequest } from '../task/task-create.domain';
import type { Task } from '../task/task.domain';

export interface DeviceMoment {
  history: DayAndTimeVersion[];
  now: string;
}

export interface NewDeviceTask {
  request: CreateTaskRequest & { operationId: string; stepId: string };
  createdAt: string;
}

export type DeviceTaskChange =
  { type: 'changed'; task: Task } | { type: 'rejected'; rejection: TaskEditorRejection };

export type DeviceRoutineChange =
  | { type: 'changed'; routine: SavedRoutine }
  | { type: 'rejected'; rejection: RoutineEditorRejection };

export interface DeviceCopy {
  tasks: Task[];
  routines: SavedRoutine[];
}
