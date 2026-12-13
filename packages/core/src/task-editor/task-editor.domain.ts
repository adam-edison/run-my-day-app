import type {
  DueDraft,
  SavedTask,
  StepStatus,
  Task,
  TaskIdRequest,
  TaskProgress,
  TaskStatus,
} from '../task/task.domain';
import type { RepeatDraft } from '../task/repeat.domain';
import type { TaskEditorRejection, TaskEditorApiInterface } from './task-editor-api.domain';

export interface StepDraft {
  key: string;
  title: string;
  estimateSeconds: number;
  status: StepStatus;
}

export interface TaskDraft {
  title: string;
  status: TaskStatus;
  steps: StepDraft[];
  due: DueDraft;
  repeat: RepeatDraft;
}

export interface DurationParts {
  hours: number;
  minutes: number;
  seconds: number;
}

export type StepPastePosition =
  { type: 'before'; key: string } | { type: 'after'; key: string } | { type: 'end' };

export interface StepPasteInput {
  position: StepPastePosition;
  copiedSteps: StepDraft[];
  toKey: (index: number) => string;
}

export type StepDeletion = { type: 'deleted'; steps: StepDraft[] } | { type: 'refused' };

export interface TaskEditorEffects {
  copySteps(steps: StepDraft[]): void;
}

export type TaskEditorPhase =
  'loading' | 'loadFailed' | 'ready' | 'confirmingLeave' | 'confirmingDelete' | 'deleting' | 'done';

export type SaveStatus = 'saved' | 'saving' | 'invalid' | 'retrying' | 'refused';

export type SaveTiming = 'typed' | 'tapped';

type DraftChangeOrigin = 'edit' | 'history';

export type StepMode = 'editing' | 'dragging' | 'selecting';

export type UnconfirmedTaskChange = 'stepDone' | 'complete' | 'skip' | 'restore' | 'delete';

interface TaskEditorFieldErrors {
  titleError: string | null;
  stepsError: string | null;
  dueDateError: string | null;
  dueTimeError: string | null;
  repeatError: string | null;
}

interface TaskEditorContents extends TaskEditorFieldErrors {
  rejection: TaskEditorRejection | null;
  unconfirmedChange: UnconfirmedTaskChange | null;
}

export interface TaskEditorStatus {
  phase: TaskEditorPhase;
  stepMode: StepMode;
  saveStatus: SaveStatus;
  isLeaveBlocked: boolean;
  canUndo: boolean;
  canRedo: boolean;
  isSavingProgress: boolean;
}

export interface TaskEditorState extends TaskEditorContents, TaskEditorStatus, TaskDraft {
  selectedKeys: string[];
}

export type ProgressAction =
  | { type: 'markStepDone'; stepId: string; timeSpentSeconds: number | null }
  | { type: 'completeTask' }
  | { type: 'skipOccurrence' };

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
}

export type TaskEditorEvent =
  | { type: 'retried' }
  | { type: 'titleChanged'; draft: TaskDraft }
  | { type: 'statusChanged'; draft: TaskDraft }
  | { type: 'dueChanged'; draft: TaskDraft }
  | { type: 'repeatChanged'; draft: TaskDraft }
  | { type: 'stepsChanged'; draft: TaskDraft; timing: SaveTiming }
  | DraftChangedEvent
  | { type: 'undoRequested' }
  | { type: 'redoRequested' }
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
  | { type: 'loaded'; task: Task }
  | { type: 'loadRefused'; rejection: TaskEditorRejection }
  | { type: 'loadFailed' }
  | { type: 'saved'; savedTask: SavedTask }
  | { type: 'saveRefused'; rejection: TaskEditorRejection }
  | { type: 'saveUnconfirmed' }
  | { type: 'stepDoneConfirmed'; stepId: string; timeSpentSeconds: number | null }
  | { type: 'stepMarkedDone'; task: Task }
  | { type: 'markRefused'; rejection: TaskEditorRejection }
  | { type: 'markUnconfirmed' }
  | { type: 'taskCompleteConfirmed' }
  | { type: 'taskCompleted'; task: Task }
  | { type: 'completeRefused'; rejection: TaskEditorRejection }
  | { type: 'completeUnconfirmed' }
  | { type: 'occurrenceSkipConfirmed' }
  | { type: 'occurrenceSkipped'; task: Task }
  | { type: 'skipRefused'; rejection: TaskEditorRejection }
  | { type: 'skipUnconfirmed' }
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
  repeatError: null,
};

export const typedChangeSaveDelayMilliseconds = 1000;

export const longestRetryDelayMilliseconds = 30_000;
