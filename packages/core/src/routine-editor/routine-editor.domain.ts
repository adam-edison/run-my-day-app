import type {
  Routine,
  RoutineIdRequest,
  RoutineRejection,
  UpdateRoutineRequest,
} from '../routine/routine.domain';
import type { Task } from '../task/task.domain';

export interface EntryDraft {
  key: string;
  id?: string;
  task: Task;
}

export interface RoutineDraft {
  name: string;
  entries: EntryDraft[];
}

export type RoutineEditorRejection = RoutineRejection | 'notFound' | 'taskMissing';

interface RoutineEditorRefusal {
  type: 'rejected';
  rejection: RoutineEditorRejection;
}

export type LoadRoutineResult = { type: 'loaded'; routine: Routine } | RoutineEditorRefusal;

export type SaveRoutineResult = { type: 'saved' } | RoutineEditorRefusal;

export interface RoutineEditorApiInterface {
  getRoutine(request: RoutineIdRequest, signal: AbortSignal): Promise<LoadRoutineResult>;
  saveRoutine(request: UpdateRoutineRequest, signal: AbortSignal): Promise<SaveRoutineResult>;
}

interface RoutineTaskApiInterface {
  listTasks(signal: AbortSignal): Promise<Task[]>;
}

export interface RoutineEditorEffects {
  fillRoutine(routine: Routine, tasks: Task[]): void;
}

type RoutineEditorPhase =
  'loading' | 'loadFailed' | 'ready' | 'saving' | 'confirmingLeave' | 'done';

interface RoutineEditorContents {
  nameError: string | null;
  rejection: RoutineEditorRejection | null;
  isSaveUnconfirmed: boolean;
}

export interface RoutineEditorState extends RoutineEditorContents {
  phase: RoutineEditorPhase;
  name: string;
  entries: EntryDraft[];
  tasks: Task[];
}

export interface RoutineEditorContext extends RoutineEditorContents {
  request: UpdateRoutineRequest;
}

export type RoutineEditorEvent =
  | { type: 'retried' }
  | { type: 'nameChanged' }
  | { type: 'entriesChanged' }
  | ({ type: 'submitted' } & RoutineDraft)
  | { type: 'leaveRequested'; hasChanges: boolean }
  | { type: 'leaveCanceled' }
  | { type: 'changesDiscarded' }
  | { type: 'loaded'; routine: Routine; tasks: Task[] }
  | { type: 'loadRefused'; rejection: RoutineEditorRejection }
  | { type: 'loadFailed' }
  | { type: 'saved' }
  | { type: 'saveRefused'; rejection: RoutineEditorRejection }
  | { type: 'saveUnconfirmed' };

export interface RoutineEditorMachineTypes {
  context: RoutineEditorContext;
  events: RoutineEditorEvent;
}

export interface RoutineEditorPieceInput {
  context: RoutineEditorContext;
  event: RoutineEditorEvent;
}

export interface RoutineEditorApis {
  routineApi: RoutineEditorApiInterface;
  taskApi: RoutineTaskApiInterface;
}
