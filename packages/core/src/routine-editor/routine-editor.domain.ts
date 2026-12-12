import type {
  Routine,
  RoutineIdRequest,
  RoutineRejection,
  UpdateRoutineRequest,
} from '../routine/routine.domain';
import type { Task } from '../task/task.domain';

export type EntryContent = { task: Task } | { routine: Routine };

export type SavableEntry = EntryContent & { id?: string; loopCount: number };

export type EntryDraft = SavableEntry & { key: string };

export interface RoutineDraft {
  name: string;
  entries: EntryDraft[];
}

export type RoutineEditorRejection = RoutineRejection | 'notFound' | 'entryMissing';

interface RoutineEditorRefusal {
  type: 'rejected';
  rejection: RoutineEditorRejection;
}

export type LoadRoutineResult = { type: 'loaded'; routine: Routine } | RoutineEditorRefusal;

export type SaveRoutineResult =
  { type: 'saved' } | { type: 'containsItself'; message: string } | RoutineEditorRefusal;

export interface RoutineEditorApiInterface {
  listRoutines(signal: AbortSignal): Promise<Routine[]>;
  getRoutine(request: RoutineIdRequest, signal: AbortSignal): Promise<LoadRoutineResult>;
  saveRoutine(request: UpdateRoutineRequest, signal: AbortSignal): Promise<SaveRoutineResult>;
}

interface RoutineTaskApiInterface {
  listTasks(signal: AbortSignal): Promise<Task[]>;
}

export interface RoutineEditorEffects {
  fillRoutine(routine: Routine, tasks: Task[], routines: Routine[]): void;
}

type RoutineEditorPhase =
  'loading' | 'loadFailed' | 'ready' | 'saving' | 'confirmingLeave' | 'done';

interface RoutineEditorContents {
  nameError: string | null;
  entriesError: string | null;
  rejection: RoutineEditorRejection | null;
  isSaveUnconfirmed: boolean;
}

export interface RoutineEditorState extends RoutineEditorContents {
  phase: RoutineEditorPhase;
  name: string;
  entries: EntryDraft[];
  tasks: Task[];
  routines: Routine[];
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
  | { type: 'loaded'; routine: Routine; tasks: Task[]; routines: Routine[] }
  | { type: 'loadRefused'; rejection: RoutineEditorRejection }
  | { type: 'loadFailed' }
  | { type: 'saved' }
  | { type: 'saveRefused'; rejection: RoutineEditorRejection }
  | { type: 'containsItself'; message: string }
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
