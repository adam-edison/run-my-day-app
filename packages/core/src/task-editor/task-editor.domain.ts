import type { Task, TaskIdRequest, UpdateTaskRequest } from '../task/task.domain';
import type { TaskRejection } from '../task-screen/task-screen.domain';

export type TaskEditorRejection = TaskRejection | 'notFound';

export interface TaskEditorRefusal {
  type: 'rejected';
  rejection: TaskEditorRejection;
}

export type LoadTaskResult = { type: 'loaded'; task: Task } | TaskEditorRefusal;

export type RenameTaskResult = { type: 'saved' } | TaskEditorRefusal;

export type DeleteTaskResult = { type: 'deleted' } | TaskEditorRefusal;

export interface TaskEditorApiInterface {
  getTask(request: TaskIdRequest, signal: AbortSignal): Promise<LoadTaskResult>;
  renameTask(request: UpdateTaskRequest, signal: AbortSignal): Promise<RenameTaskResult>;
  deleteTask(request: TaskIdRequest, signal: AbortSignal): Promise<DeleteTaskResult>;
}

export interface TaskEditorEffects {
  fillTitle(title: string): void;
}

type TaskEditorPhase =
  'loading' | 'loadFailed' | 'ready' | 'saving' | 'confirmingDelete' | 'deleting' | 'done';

export type UnconfirmedTaskChange = 'save' | 'delete';

interface TaskEditorContents {
  titleError: string | null;
  rejection: TaskEditorRejection | null;
  unconfirmedChange: UnconfirmedTaskChange | null;
}

export interface TaskEditorState extends TaskEditorContents {
  phase: TaskEditorPhase;
  title: string;
}

export interface TaskEditorContext extends TaskEditorContents {
  request: UpdateTaskRequest;
}

export type TaskEditorEvent =
  | { type: 'retried' }
  | { type: 'titleChanged' }
  | { type: 'submitted'; title: string }
  | { type: 'deleteRequested' }
  | { type: 'deleteCanceled' }
  | { type: 'deleteConfirmed' }
  | { type: 'loaded'; task: Task }
  | { type: 'loadRefused'; rejection: TaskEditorRejection }
  | { type: 'loadFailed' }
  | { type: 'saved' }
  | { type: 'saveRefused'; rejection: TaskEditorRejection }
  | { type: 'saveUnconfirmed' }
  | { type: 'deleted' }
  | { type: 'deleteRefused'; rejection: TaskEditorRejection }
  | { type: 'deleteUnconfirmed' };

export interface TaskEditorMachineTypes {
  context: TaskEditorContext;
  events: TaskEditorEvent;
}

export interface TaskEditorPieceInput {
  context: TaskEditorContext;
  event: TaskEditorEvent;
}

export type AttemptTaskEditorRequest<Request extends TaskIdRequest> = (
  api: TaskEditorApiInterface,
  request: Request,
  signal: AbortSignal
) => Promise<TaskEditorEvent>;

export const initialTaskEditorContents: TaskEditorContext = {
  request: { id: '', title: '' },
  titleError: null,
  rejection: null,
  unconfirmedChange: null,
};
