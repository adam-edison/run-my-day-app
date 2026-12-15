import type { DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import type { CreateTaskRequest, NewTaskDraft, NewTaskErrors } from '../task/new-task.domain';
import type { TaskRejection, TaskSaveEvent } from '../task/task.domain';

export interface TaskCaptureEffects {
  closeCapture(): void;
  openTask(id: string): void;
}

type TaskCapturePhase = 'ready' | 'saving' | 'saved' | 'saveUnconfirmed';

interface TaskCaptureContents extends NewTaskErrors {
  dayAndTimeHistory: DayAndTimeVersion[];
  saveRejection: TaskRejection | null;
}

export interface TaskCaptureState extends TaskCaptureContents {
  phase: TaskCapturePhase;
  draft: NewTaskDraft;
}

export interface TaskCaptureContext extends TaskCaptureContents {
  request: CreateTaskRequest;
  opensTask: boolean;
}

export type TaskCaptureEvent =
  | { type: 'draftChanged' }
  | { type: 'submitted'; draft: NewTaskDraft; opensTask: boolean }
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
  request: { title: '', status: 'ready', due: null, repeat: null },
  opensTask: false,
  titleError: null,
  dueError: null,
  saveRejection: null,
};
