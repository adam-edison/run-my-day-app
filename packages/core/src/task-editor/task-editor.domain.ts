import type {
  MarkStepDoneRequest,
  StepStatus,
  Task,
  TaskIdRequest,
  TaskPriority,
  TaskRejection,
  TaskStatus,
  UpdateTaskRequest,
} from '../task/task.domain';

export interface StepDraft {
  key: string;
  id?: string;
  title: string;
  estimateSeconds: number;
  loopCount: number;
  status: StepStatus;
  groupKey: string | null;
}

export interface GroupDraft {
  key: string;
  id?: string;
  title: string;
  loopCount: number;
  parentKey: string | null;
}

export interface StepListDraft {
  steps: StepDraft[];
  groups: GroupDraft[];
}

export interface StepRange {
  first: number;
  last: number;
}

export type PlacedRow =
  | {
      type: 'group';
      key: string;
      group: GroupDraft;
      depth: number;
      estimateSeconds: number;
      range: StepRange;
    }
  | { type: 'step'; key: string; step: StepDraft; depth: number; index: number; range: StepRange };

export type StepGrouping = ({ type: 'grouped' } & StepListDraft) | { type: 'refused' };

export type MoveDirection = 'up' | 'down';

export type StepListRow = PlacedRow & { canMoveUp: boolean; canMoveDown: boolean };

export interface TaskDraft extends StepListDraft {
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
}

export interface DurationParts {
  hours: number;
  minutes: number;
  seconds: number;
}

export interface StepPasteInput {
  afterKey: string;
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

export type MarkStepDoneResult = { type: 'markedDone'; task: Task } | TaskEditorRefusal;

export interface TaskEditorApiInterface {
  getTask(request: TaskIdRequest, signal: AbortSignal): Promise<LoadTaskResult>;
  saveTask(request: UpdateTaskRequest, signal: AbortSignal): Promise<SaveTaskResult>;
  markStepDone(request: MarkStepDoneRequest, signal: AbortSignal): Promise<MarkStepDoneResult>;
  deleteTask(request: TaskIdRequest, signal: AbortSignal): Promise<DeleteTaskResult>;
}

export interface TaskEditorEffects {
  fillTask(task: Task): void;
  applyStepDone(task: Task): void;
}

type TaskEditorPhase =
  | 'loading'
  | 'loadFailed'
  | 'ready'
  | 'saving'
  | 'markingStepDone'
  | 'confirmingLeave'
  | 'confirmingDelete'
  | 'deleting'
  | 'done';

export type UnconfirmedTaskChange = 'save' | 'stepDone' | 'delete';

export type UnconfirmedEventType = 'saveUnconfirmed' | 'markUnconfirmed' | 'deleteUnconfirmed';

interface TaskEditorContents {
  titleError: string | null;
  stepsError: string | null;
  rejection: TaskEditorRejection | null;
  unconfirmedChange: UnconfirmedTaskChange | null;
}

export interface TaskEditorState extends TaskEditorContents {
  phase: TaskEditorPhase;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  steps: StepDraft[];
  groups: GroupDraft[];
}

export interface TaskEditorContext extends TaskEditorContents {
  request: UpdateTaskRequest;
}

export type TaskEditorEvent =
  | { type: 'retried' }
  | { type: 'titleChanged' }
  | { type: 'statusChanged' }
  | { type: 'priorityChanged' }
  | { type: 'stepsChanged' }
  | { type: 'stepDeleteRefused' }
  | ({ type: 'submitted' } & TaskDraft)
  | { type: 'stepDoneConfirmed'; stepId: string; timeSpentSeconds: number | null }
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
  | { type: 'stepMarkedDone'; task: Task }
  | { type: 'markRefused'; rejection: TaskEditorRejection }
  | { type: 'markUnconfirmed' }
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
  request: { id: '', title: '', steps: [] },
  titleError: null,
  stepsError: null,
  rejection: null,
  unconfirmedChange: null,
};
