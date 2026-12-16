import type {
  DayAndTimeHistoryApiInterface,
  DayAndTimeVersion,
} from '../day-and-time/day-and-time.domain';
import type {
  Due,
  DueDraft,
  MarkStepDoneRequest,
  RestoreProgressRequest,
  SavedTask,
  StepStatus,
  Task,
  TaskIdRequest,
  TaskRejection,
  TaskProgress,
  TaskStatus,
  UpdateTaskRequest,
} from '../task/task.domain';
import type { TaskPriority } from '../task/task-priority.domain';
import type { Repeat } from '../task/repeat.domain';
import type { StepLimitRefusal } from '../task/step-limits.domain';

export interface StepDraft {
  key: string;
  title: string;
  estimateSeconds: number;
  status: StepStatus;
}

export interface TaskDraft {
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  steps: StepDraft[];
  due: DueDraft;
  repeat: Repeat | null;
}

type TaskConflict = 'doneStepLocked' | 'endCountBelowCompletions' | 'taskLocked' | 'alreadyDone';
export type TaskEditorRejection = TaskRejection | 'notFound' | TaskConflict | StepLimitRefusal;

export type TaskEditorRefusal = { type: 'rejected'; rejection: TaskEditorRejection };

export type LoadTaskResult = { type: 'loaded'; task: Task } | TaskEditorRefusal;

export type SaveTaskResult = { type: 'saved'; savedTask: SavedTask } | TaskEditorRefusal;

export type DeleteTaskResult = { type: 'deleted' } | TaskEditorRefusal;

export type MarkStepDoneResult = { type: 'markedDone'; task: Task } | TaskEditorRefusal;

export type CompleteTaskResult = { type: 'completed'; task: Task } | TaskEditorRefusal;

export type RestoreProgressResult = { type: 'restored'; task: Task } | TaskEditorRefusal;

export interface TaskEditorApiInterface {
  getTask(request: TaskIdRequest, signal: AbortSignal): Promise<LoadTaskResult>;
  saveTask(request: UpdateTaskRequest, signal: AbortSignal): Promise<SaveTaskResult>;
  markStepDone(request: MarkStepDoneRequest, signal: AbortSignal): Promise<MarkStepDoneResult>;
  completeTask(request: TaskIdRequest, signal: AbortSignal): Promise<CompleteTaskResult>;
  restoreProgress(
    request: RestoreProgressRequest,
    signal: AbortSignal
  ): Promise<RestoreProgressResult>;
  deleteTask(request: TaskIdRequest, signal: AbortSignal): Promise<DeleteTaskResult>;
}

export interface TaskEditorEffects {
  copySteps(steps: StepDraft[]): void;
}

export type TaskEditorPhase =
  'loading' | 'loadFailed' | 'ready' | 'confirmingLeave' | 'confirmingDelete' | 'deleting' | 'done';

export type SaveStatus = 'saved' | 'saving' | 'invalid' | 'retrying' | 'refused';

export type SaveTiming = 'typed' | 'tapped';

type DraftChangeOrigin = 'edit' | 'history';

export type StepMode = 'editing' | 'dragging' | 'selecting';

export type UnconfirmedTaskChange = 'stepDone' | 'complete' | 'restore' | 'delete';

interface TaskEditorFieldErrors {
  titleError: string | null;
  stepsError: string | null;
  dueDateError: string | null;
  dueTimeError: string | null;
}

interface TaskEditorContents extends TaskEditorFieldErrors {
  rejection: TaskEditorRejection | null;
  unconfirmedChange: UnconfirmedTaskChange | null;
  completedDue: Due | null;
}

export type CompletionPhase = 'hidden' | 'moving' | 'moved';

export interface TaskEditorStatus {
  phase: TaskEditorPhase;
  stepMode: StepMode;
  saveStatus: SaveStatus;
  isLeaveBlocked: boolean;
  canUndo: boolean;
  canRedo: boolean;
  isSavingProgress: boolean;
  completionPhase: CompletionPhase;
}

export interface TaskEditorState extends TaskEditorContents, TaskEditorStatus, TaskDraft {
  selectedKeys: string[];
}

export type ProgressAction =
  | { type: 'markStepDone'; stepId: string; timeSpentSeconds: number | null }
  | { type: 'completeTask' };

export type HistoryEntry =
  | { kind: 'draft'; draft: TaskDraft }
  | { kind: 'progress'; before: TaskProgress; action: ProgressAction };

export interface TaskEditorContext extends TaskEditorContents {
  taskId: string;
  draft: TaskDraft;
  savedStatus: TaskStatus;
  editEventId: string;
  hasPendingChange: boolean;
  isLeaving: boolean;
  retryCount: number;
  selectedKeys: string[];
  savedProgress: TaskProgress;
  pendingAction: ProgressAction;
  isReplaying: boolean;
  undoEntries: HistoryEntry[];
  redoEntries: HistoryEntry[];
  typingField: string | null;
  dayAndTimeHistory: DayAndTimeVersion[];
}

export type TaskEditorEvent =
  | { type: 'retried' }
  | { type: 'titleChanged'; draft: TaskDraft }
  | { type: 'statusChanged'; draft: TaskDraft }
  | { type: 'priorityChanged'; draft: TaskDraft }
  | { type: 'dueChanged'; draft: TaskDraft; timing: SaveTiming }
  | { type: 'stepsChanged'; draft: TaskDraft; timing: SaveTiming }
  | DraftChangedEvent
  | { type: 'undoRequested' }
  | { type: 'redoRequested' }
  | { type: 'completionClosed' }
  | { type: 'stepDeleteRefused' }
  | { type: 'dragStarted' }
  | { type: 'dragEnded' }
  | { type: 'selectStarted' }
  | { type: 'selectEnded' }
  | { type: 'stepToggled'; key: string }
  | { type: 'allSelected'; keys: string[] }
  | { type: 'noneSelected' }
  | { type: 'copied'; steps: StepDraft[] }
  | { type: 'pasted'; draft: TaskDraft }
  | { type: 'stepsDeleted'; draft: TaskDraft }
  | { type: 'deleteRequested' }
  | { type: 'leaveRequested' }
  | { type: 'leaveCanceled' }
  | { type: 'changesDiscarded' }
  | { type: 'deleteCanceled' }
  | { type: 'deleteConfirmed' }
  | { type: 'loaded'; task: Task; dayAndTimeHistory: DayAndTimeVersion[] }
  | { type: 'loadRefused'; rejection: TaskEditorRejection }
  | { type: 'loadFailed' }
  | { type: 'saved'; savedTask: SavedTask }
  | { type: 'saveRefused'; rejection: TaskEditorRejection }
  | { type: 'saveUnconfirmed' }
  | { type: 'stepDoneConfirmed'; stepId: string; timeSpentSeconds: number | null }
  | { type: 'stepMarkedDone'; task: Task }
  | { type: 'stepFoundDone'; task: Task }
  | { type: 'markRefused'; rejection: TaskEditorRejection }
  | { type: 'markUnconfirmed' }
  | { type: 'taskCompleteConfirmed' }
  | { type: 'taskCompleted'; task: Task }
  | { type: 'completeRefused'; rejection: TaskEditorRejection }
  | { type: 'completeUnconfirmed' }
  | { type: 'progressRestoreRequested'; progress: TaskProgress }
  | { type: 'progressRedoRequested'; action: ProgressAction }
  | { type: 'progressRestored'; task: Task }
  | { type: 'restoreRefused'; rejection: TaskEditorRejection }
  | { type: 'restoreUnconfirmed' }
  | { type: 'deleted' }
  | { type: 'deleteRefused'; rejection: TaskEditorRejection }
  | { type: 'deleteUnconfirmed' };

interface DraftChangedEvent {
  type: 'draftChanged';
  draft: TaskDraft;
  previous: TaskDraft;
  timing: SaveTiming;
  origin: DraftChangeOrigin;
}

export interface TaskEditorApis {
  taskApi: TaskEditorApiInterface;
  dayAndTimeApi: DayAndTimeHistoryApiInterface;
}

export interface TaskEditorInput extends TaskIdRequest {
  editEventId: string;
}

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

export const noFieldErrors: TaskEditorFieldErrors = {
  titleError: null,
  stepsError: null,
  dueDateError: null,
  dueTimeError: null,
};

export const typedChangeSaveDelayMilliseconds = 1000;

export const completionMoveDelayMilliseconds = 1000;

export const longestRetryDelayMilliseconds = 30_000;
