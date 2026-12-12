import type {
  DueDraft,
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

export type SaveTaskResult = { type: 'saved' } | TaskEditorRefusal;

export type DeleteTaskResult = { type: 'deleted' } | TaskEditorRefusal;

export interface TaskEditorApiInterface {
  getTask(request: TaskIdRequest, signal: AbortSignal): Promise<LoadTaskResult>;
  saveTask(request: UpdateTaskRequest, signal: AbortSignal): Promise<SaveTaskResult>;
  deleteTask(request: TaskIdRequest, signal: AbortSignal): Promise<DeleteTaskResult>;
}

export interface TaskEditorEffects {
  fillTask(task: Task): void;
  copySteps(steps: StepDraft[]): void;
}

type TaskEditorPhase =
  | 'loading'
  | 'loadFailed'
  | 'ready'
  | 'saving'
  | 'confirmingLeave'
  | 'confirmingDelete'
  | 'deleting'
  | 'done';

export type StepMode = 'editing' | 'dragging' | 'selecting';

export type UnconfirmedTaskChange = 'save' | 'delete';

interface TaskEditorContents {
  titleError: string | null;
  stepsError: string | null;
  dueDateError: string | null;
  dueTimeError: string | null;
  rejection: TaskEditorRejection | null;
  unconfirmedChange: UnconfirmedTaskChange | null;
}

export interface TaskEditorState extends TaskEditorContents, TaskDraft {
  phase: TaskEditorPhase;
  stepMode: StepMode | null;
  selectedKeys: string[];
}

export interface TaskEditorContext extends TaskEditorContents {
  request: UpdateTaskRequest;
  selectedKeys: string[];
}

export type TaskEditorEvent =
  | { type: 'retried' }
  | { type: 'titleChanged' }
  | { type: 'stepsChanged' }
  | { type: 'dueChanged' }
  | { type: 'stepDeleteRefused' }
  | { type: 'dragStarted' }
  | { type: 'dragEnded' }
  | { type: 'selectStarted' }
  | { type: 'selectEnded' }
  | { type: 'stepToggled'; key: string }
  | { type: 'allSelected'; keys: string[] }
  | { type: 'noneSelected' }
  | { type: 'copied'; steps: StepDraft[] }
  | { type: 'pasted' }
  | { type: 'stepsDeleted' }
  | { type: 'submitted'; draft: TaskDraft }
  | { type: 'deleteRequested' }
  | { type: 'leaveRequested'; hasChanges: boolean }
  | { type: 'leaveCanceled' }
  | { type: 'changesDiscarded' }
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
  request: { id: '', title: '', steps: [], due: null },
  titleError: null,
  stepsError: null,
  dueDateError: null,
  dueTimeError: null,
  rejection: null,
  unconfirmedChange: null,
  selectedKeys: [],
};
