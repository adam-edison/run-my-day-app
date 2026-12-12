import type { CreateTaskRequest, TaskRejection } from '../task/task.domain';
import type { TaskSaveEvent } from '../task-screen/task-screen.domain';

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
  request: { title: '' },
  titleError: null,
  saveRejection: null,
};
