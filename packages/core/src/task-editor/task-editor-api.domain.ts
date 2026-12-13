import type {
  MarkStepDoneRequest,
  RestoreProgressRequest,
  SavedTask,
  Task,
  TaskIdRequest,
  TaskRejection,
  UpdateTaskRequest,
} from '../task/task.domain';

export type TaskEditorRejection =
  TaskRejection | 'notFound' | 'doneStepLocked' | 'settingsMissing' | 'noLaterOccurrence';

export interface TaskEditorRefusal {
  type: 'rejected';
  rejection: TaskEditorRejection;
}

export type LoadTaskResult = { type: 'loaded'; task: Task } | TaskEditorRefusal;

export type SaveTaskResult = { type: 'saved'; savedTask: SavedTask } | TaskEditorRefusal;

export type DeleteTaskResult = { type: 'deleted' } | TaskEditorRefusal;

export type MarkStepDoneResult = { type: 'markedDone'; task: Task } | TaskEditorRefusal;

export type CompleteTaskResult = { type: 'completed'; task: Task } | TaskEditorRefusal;

export type SkipOccurrenceResult = { type: 'skipped'; task: Task } | TaskEditorRefusal;

export type RestoreProgressResult = { type: 'restored'; task: Task } | TaskEditorRefusal;

export interface TaskEditorApiInterface {
  getTask(request: TaskIdRequest, signal: AbortSignal): Promise<LoadTaskResult>;
  saveTask(request: UpdateTaskRequest, signal: AbortSignal): Promise<SaveTaskResult>;
  markStepDone(request: MarkStepDoneRequest, signal: AbortSignal): Promise<MarkStepDoneResult>;
  completeTask(request: TaskIdRequest, signal: AbortSignal): Promise<CompleteTaskResult>;
  skipOccurrence(request: TaskIdRequest, signal: AbortSignal): Promise<SkipOccurrenceResult>;
  restoreProgress(
    request: RestoreProgressRequest,
    signal: AbortSignal
  ): Promise<RestoreProgressResult>;
  deleteTask(request: TaskIdRequest, signal: AbortSignal): Promise<DeleteTaskResult>;
}
