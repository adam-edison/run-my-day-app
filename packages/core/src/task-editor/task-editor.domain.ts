import type { EditorDrafts, EditorPhase } from '../editor/editor.domain';
import type {
  DayAndTimeHistoryApiInterface,
  DayAndTimeVersion,
} from '../day-and-time/day-and-time.domain';
import type { Due, DueDraft, SavedTask, Task, TaskStatus } from '../task/task.domain';
import type { Completion } from '../task/completion-undo.domain';
import type { TaskIdRequest, TaskProgress } from '../task/task-request.domain';
import type { TaskPriority } from '../task/task-priority.domain';
import type { Repeat } from '../task/repeat.domain';
import type { StepDraft, StepGroupDraft, StepItem } from './step-draft.domain';
import type { TaskDraftChange } from './task-draft-changes.domain';
import type { TaskEditorApiInterface, TaskEditorRejection } from './task-editor-api.domain';

export interface TaskDraft {
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  categoryId: string | null;
  tagIds: string[];
  notes: string;
  announcesResuming?: boolean | undefined;
  extraCompletions?: boolean | undefined;
  groups: StepGroupDraft[];
  steps: StepDraft[];
  due: DueDraft;
  repeat: Repeat | null;
}

export interface TaskEditorEffects {
  createId(): string;
  copySteps(items: StepItem[]): void;
}

export type TaskEditorPhase = EditorPhase;

export type SaveStatus = 'saved' | 'saving' | 'invalid' | 'retrying' | 'refused';

export type SaveTiming = 'typed' | 'tapped';

type DraftChangeOrigin = 'edit' | 'undo' | 'redo';

export type StepMode = 'editing' | 'dragging' | 'selecting' | 'inserting';

export type UnconfirmedTaskChange = 'stepDone' | 'stepReady' | 'complete' | 'restore';

interface TaskEditorFieldErrors {
  titleError: string | null;
  notesError: string | null;
  stepsError: string | null;
  dueDateError: string | null;
  dueTimeError: string | null;
}

interface TaskEditorContents extends TaskEditorFieldErrors {
  rejection: TaskEditorRejection | null;
  tooLongRoutineNames: string[];
  unconfirmedChange: UnconfirmedTaskChange | null;
  completedDue: Due | null;
}

export type CompletionPhase = 'hidden' | 'moving' | 'moved' | 'stayed';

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
  | { type: 'setStepReady'; stepId: string }
  | { type: 'completeTask'; keepsOpenSteps?: true | undefined };

interface NamedCompletion extends Completion {
  id: string;
}

export type HistoryEntry =
  | { kind: 'draft'; undo: TaskDraftChange; redo: TaskDraftChange }
  | { kind: 'progress'; completion: NamedCompletion; action: ProgressAction };

export interface Postponement {
  from: string;
  to: string;
}

export interface TaskEditorContext extends TaskEditorContents, EditorDrafts<TaskDraft> {
  taskId: string;
  heldTask: Task | null;
  editEventId: string;
  undoRepeatRemoval: boolean;
  isDueUndone: boolean;
  postponements: Postponement[];
  isLeaving: boolean;
  retryCount: number;
  selectedKeys: string[];
  savedProgress: TaskProgress;
  pendingAction: ProgressAction;
  pendingCompletionId: string;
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
  | { type: 'labelsChanged'; draft: TaskDraft }
  | { type: 'notesChanged'; draft: TaskDraft }
  | { type: 'announcesResumingChanged'; draft: TaskDraft }
  | { type: 'extraCompletionsChanged'; draft: TaskDraft }
  | { type: 'dueChanged'; draft: TaskDraft; timing: SaveTiming }
  | { type: 'stepsChanged'; draft: TaskDraft; timing: SaveTiming }
  | ({ type: 'draftRestored' } & KeptTaskDraft)
  | DraftChangedEvent
  | { type: 'undoRequested' }
  | { type: 'redoRequested' }
  | { type: 'completionClosed' }
  | { type: 'stepDeleteRefused' }
  | { type: 'dragStarted' }
  | { type: 'dragEnded' }
  | { type: 'selectStarted' }
  | { type: 'selectEnded' }
  | { type: 'insertStarted' }
  | { type: 'insertEnded' }
  | { type: 'stepToggled'; key: string }
  | { type: 'allSelected'; keys: string[] }
  | { type: 'noneSelected' }
  | { type: 'copied'; items: StepItem[] }
  | { type: 'draftReplaced'; draft: TaskDraft }
  | { type: 'stepsDeleted'; draft: TaskDraft }
  | { type: 'archiveRequested' }
  | { type: 'leaveRequested' }
  | { type: 'leaveCanceled' }
  | { type: 'changesDiscarded' }
  | { type: 'archiveCanceled' }
  | { type: 'archiveConfirmed' }
  | { type: 'loaded'; task: Task; dayAndTimeHistory: DayAndTimeVersion[] }
  | { type: 'loadRefused'; rejection: TaskEditorRejection }
  | { type: 'loadFailed' }
  | { type: 'saved'; savedTask: SavedTask }
  | { type: 'itemRefreshed'; task: Task }
  | { type: 'saveRefused'; rejection: TaskEditorRejection; tooLongRoutineNames: string[] }
  | { type: 'saveUnconfirmed' }
  | { type: 'stepDoneConfirmed'; stepId: string; timeSpentSeconds: number | null }
  | { type: 'stepMarkedDone'; task: Task }
  | { type: 'stepFoundDone'; task: Task }
  | { type: 'markRefused'; rejection: TaskEditorRejection }
  | { type: 'markUnconfirmed' }
  | { type: 'stepReadyChosen'; stepId: string }
  | { type: 'stepSetReady'; task: Task }
  | { type: 'readyRefused'; rejection: TaskEditorRejection }
  | { type: 'readyUnconfirmed' }
  | { type: 'taskCompleteConfirmed'; keepsOpenSteps?: true | undefined }
  | { type: 'taskCompleted'; task: Task }
  | { type: 'completeRefused'; rejection: TaskEditorRejection }
  | { type: 'completeUnconfirmed' }
  | { type: 'progressRestoreRequested'; progress: TaskProgress }
  | { type: 'completionUndoRequested'; completion: NamedCompletion }
  | { type: 'progressRedoRequested'; action: ProgressAction }
  | { type: 'progressRestored'; task: Task }
  | { type: 'restoreRefused'; rejection: TaskEditorRejection }
  | { type: 'restoreUnconfirmed' }
  | { type: 'undoDropped' };

interface DraftChangedEvent {
  type: 'draftChanged';
  draft: TaskDraft;
  previous: TaskDraft;
  timing: SaveTiming;
  origin: DraftChangeOrigin;
}

export interface KeptTaskDraft {
  saved: TaskDraft;
  draft: TaskDraft;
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

export const noFieldErrors: TaskEditorFieldErrors = {
  titleError: null,
  notesError: null,
  stepsError: null,
  dueDateError: null,
  dueTimeError: null,
};
