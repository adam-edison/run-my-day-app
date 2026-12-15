import type { CreateTaskRequest } from '../task/new-task.domain';
import type { TaskRejection, TaskSaveEvent } from '../task/task.domain';

export interface TaskCaptureEffects {
  closeCapture(): void;
}

type TaskCapturePhase = 'ready' | 'saving' | 'saved' | 'saveUnconfirmed';

interface TaskCaptureContents {
  titleError: string | null;
  saveRejection: TaskRejection | null;
}

export interface TaskCaptureState extends TaskCaptureContents {
  phase: TaskCapturePhase;
  title: string;
}

export interface TaskCaptureContext extends TaskCaptureContents {
  request: CreateTaskRequest;
}

type TaskCaptureEvent =
  { type: 'titleChanged' } | { type: 'submitted'; title: string } | TaskSaveEvent;

export interface TaskCaptureMachineTypes {
  context: TaskCaptureContext;
  events: TaskCaptureEvent;
}

export interface TaskCapturePieceInput {
  context: TaskCaptureContext;
  event: TaskCaptureEvent;
}

export const initialTaskCaptureContents: TaskCaptureContext = {
  request: { title: '', status: 'ready', due: null, repeat: null },
  titleError: null,
  saveRejection: null,
};
