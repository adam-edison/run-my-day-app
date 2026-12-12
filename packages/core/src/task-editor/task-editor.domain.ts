import type {
  DueDraft,
  SavedTask,
  Task,
  TaskIdRequest,
  TaskRejection,
  UpdateTaskRequest,
} from '../task/task.domain';

export interface StepDraft {
  key: string;
  id?: string;
  title: string;
  estimateSeconds: number;
}

export interface TaskDraft {
  title: string;
  steps: StepDraft[];
  due: DueDraft;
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

export type TaskEditorRejection = TaskRejection | 'notFound';

export interface TaskEditorRefusal {
  type: 'rejected';
  rejection: TaskEditorRejection;
}

export type LoadTaskResult = { type: 'loaded'; task: Task } | TaskEditorRefusal;

export type SaveTaskResult = { type: 'saved'; savedTask: SavedTask } | TaskEditorRefusal;

export type DeleteTaskResult = { type: 'deleted' } | TaskEditorRefusal;

export interface TaskEditorApiInterface {
  getTask(request: TaskIdRequest, signal: AbortSignal): Promise<LoadTaskResult>;
  saveTask(request: UpdateTaskRequest, signal: AbortSignal): Promise<SaveTaskResult>;
  deleteTask(request: TaskIdRequest, signal: AbortSignal): Promise<DeleteTaskResult>;
}

export interface TaskEditorEffects {
  copySteps(steps: StepDraft[]): void;
}

export type TaskEditorPhase =
  'loading' | 'loadFailed' | 'ready' | 'confirmingLeave' | 'confirmingDelete' | 'deleting' | 'done';

export type SaveStatus = 'saved' | 'saving' | 'invalid' | 'retrying' | 'refused';

export type SaveTiming = 'typed' | 'tapped';

export type StepMode = 'editing' | 'dragging' | 'selecting';

export type UnconfirmedTaskChange = 'delete';

interface TaskEditorFieldErrors {
  titleError: string | null;
  stepsError: string | null;
  dueDateError: string | null;
  dueTimeError: string | null;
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
}

export interface TaskEditorState extends TaskEditorContents, TaskEditorStatus, TaskDraft {
  selectedKeys: string[];
}

export interface TaskEditorContext extends TaskEditorContents {
  taskId: string;
  draft: TaskDraft;
  editEventId: string | null;
  stepIds: Record<string, string>;
  savingKeys: string[];
  hasPendingChange: boolean;
  isLeaving: boolean;
  retryCount: number;
  selectedKeys: string[];
}

export type TaskEditorEvent =
  | { type: 'retried' }
  | { type: 'titleChanged'; draft: TaskDraft }
  | { type: 'dueChanged'; draft: TaskDraft }
  | { type: 'stepsChanged'; draft: TaskDraft; timing: SaveTiming }
  | { type: 'draftChanged'; draft: TaskDraft; timing: SaveTiming }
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

export const noFieldErrors: TaskEditorFieldErrors = {
  titleError: null,
  stepsError: null,
  dueDateError: null,
  dueTimeError: null,
};

export const typedChangeSaveDelayMilliseconds = 1000;

export const longestRetryDelayMilliseconds = 30_000;

export function createTaskEditorContext(taskId: string): TaskEditorContext {
  return {
    ...noFieldErrors,
    taskId,
    draft: { title: '', steps: [], due: { date: '', time: '' } },
    editEventId: null,
    stepIds: {},
    savingKeys: [],
    hasPendingChange: false,
    isLeaving: false,
    retryCount: 0,
    rejection: null,
    unconfirmedChange: null,
    selectedKeys: [],
  };
}
