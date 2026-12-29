import type { DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import type { NewTaskDraft, NewTaskErrors } from '../task/new-task.domain';
import type { TaskRejection } from '../task/task.domain';
import type { CreateTaskRequest, TaskSaveEvent } from '../task/task-create.domain';

export interface CapturedTask {
  id: string;
  isEditorWanted: boolean;
}

export interface TaskCaptureEffects {
  finishCapture(task: CapturedTask): void;
  refreshTasks(): void;
}

export interface TaskCaptureContext extends NewTaskErrors {
  dayAndTimeHistory: DayAndTimeVersion[];
  request: CreateTaskRequest;
  isEditorWanted: boolean;
  unconfirmedRequest: CreateTaskRequest | null;
  isSaveUnconfirmed: boolean;
  saveRejection: TaskRejection | null;
}

export type TaskCaptureEvent =
  | { type: 'opened' }
  | { type: 'draftChanged' }
  | { type: 'submitted'; draft: NewTaskDraft; operationId: string; isEditorWanted: boolean }
  | { type: 'dayAndTimeLoaded'; dayAndTimeHistory: DayAndTimeVersion[] }
  | TaskSaveEvent;

export interface TaskCaptureMachineTypes {
  context: TaskCaptureContext;
  events: TaskCaptureEvent;
}

export interface TaskCapturePieceInput {
  context: TaskCaptureContext;
  event: TaskCaptureEvent;
}

export const initialTaskCaptureContents: TaskCaptureContext = {
  dayAndTimeHistory: [],
  request: {
    title: '',
    status: 'ready',
    priority: 'none',
    categoryId: null,
    tagIds: [],
    due: null,
    repeat: null,
  },
  isEditorWanted: false,
  unconfirmedRequest: null,
  isSaveUnconfirmed: false,
  titleError: null,
  dueError: null,
  saveRejection: null,
};
