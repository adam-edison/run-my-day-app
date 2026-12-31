import type { Completion } from '../task/completion-undo.domain';
import type { TaskLimitRefusal } from '../task/step-limits.domain';
import type {
  CompleteTaskRequest,
  InterruptStepRequest,
  SetStepReadyRequest,
} from '../task/task-change.domain';
import type {
  MarkStepDoneRequest,
  RestoreProgressRequest,
  TaskIdRequest,
  UndoCompletionRequest,
  UpdateTaskRequest,
} from '../task/task-request.domain';
import type { SavedTask, Task, TaskRejection } from '../task/task.domain';

type TaskConflict =
  | 'doneStepLocked'
  | 'endCountBelowCompletions'
  | 'taskLocked'
  | 'alreadyDone'
  | 'lastStepDeleted'
  | 'repeatDoesNotFit'
  | 'undoOutdated';

export type TaskEditorRejection = TaskRejection | 'notFound' | TaskConflict | TaskLimitRefusal;

export type TaskEditorRefusal = { type: 'rejected'; rejection: TaskEditorRejection };

export type LoadTaskResult = { type: 'loaded'; task: Task } | TaskEditorRefusal;

export type SaveTaskResult =
  | { type: 'saved'; savedTask: SavedTask }
  | TaskEditorRefusal
  | { type: 'routinesTooLong'; routineNames: string[] };

export type MarkStepDoneResult = { type: 'markedDone'; task: Task } | TaskEditorRefusal;

export type SetStepReadyResult = { type: 'setReady'; task: Task } | TaskEditorRefusal;

export type InterruptStepResult = { type: 'interrupted'; task: Task } | TaskEditorRefusal;

export type CompleteTaskResult = { type: 'completed'; task: Task } | TaskEditorRefusal;

export type RestoreProgressResult = { type: 'restored'; task: Task } | TaskEditorRefusal;

export interface CompletionUndoInput extends UndoCompletionRequest {
  completion: Completion;
}

export interface TaskEditorApiInterface {
  getTask(request: TaskIdRequest, signal: AbortSignal): Promise<LoadTaskResult>;
  saveTask(request: UpdateTaskRequest, signal: AbortSignal): Promise<SaveTaskResult>;
  markStepDone(request: MarkStepDoneRequest, signal: AbortSignal): Promise<MarkStepDoneResult>;
  setStepReady(request: SetStepReadyRequest, signal: AbortSignal): Promise<SetStepReadyResult>;
  completeTask(request: CompleteTaskRequest, signal: AbortSignal): Promise<CompleteTaskResult>;
  undoCompletion(request: CompletionUndoInput, signal: AbortSignal): Promise<RestoreProgressResult>;
  restoreProgress(
    request: RestoreProgressRequest,
    signal: AbortSignal
  ): Promise<RestoreProgressResult>;
}

export interface RunStepApiInterface extends Pick<
  TaskEditorApiInterface,
  'markStepDone' | 'setStepReady'
> {
  interruptStep(request: InterruptStepRequest, signal: AbortSignal): Promise<InterruptStepResult>;
}
