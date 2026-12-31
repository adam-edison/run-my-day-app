import type { DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import type { AfterAdd, CapturedItem } from '../name-capture/name-capture.domain';
import type { NewTaskDraft, NewTaskErrors } from '../task/new-task.domain';
import type { TaskRejection } from '../task/task.domain';
import type { CreateTaskRequest, TaskSaveEvent } from '../task/task-create.domain';

export type CapturedTask = CapturedItem;

export interface TaskCaptureEffects {
  finishCapture(task: CapturedTask): void;
  refreshTasks(): void;
}

export interface TaskCaptureContext extends NewTaskErrors {
  dayAndTimeHistory: DayAndTimeVersion[];
  request: CreateTaskRequest;
  afterAdd: AfterAdd;
  unconfirmedRequest: CreateTaskRequest | null;
  isSaveUnconfirmed: boolean;
  saveRejection: TaskRejection | null;
}

export type TaskCaptureEvent =
  | { type: 'opened' }
  | { type: 'draftChanged' }
  | { type: 'submitted'; draft: NewTaskDraft; operationId: string; afterAdd: AfterAdd }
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
  afterAdd: 'close',
  unconfirmedRequest: null,
  isSaveUnconfirmed: false,
  titleError: null,
  dueError: null,
  saveRejection: null,
};
