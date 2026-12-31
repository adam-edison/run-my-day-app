import type { EditorDrafts, EditorPhase, EntryListEvent } from '../editor/editor.domain';
import type { ListDraft, ListDraftChange } from '../editor/list-draft.domain';
import type {
  DayAndTimeHistoryApiInterface,
  DayAndTimeVersion,
} from '../day-and-time/day-and-time.domain';
import type {
  Routine,
  RoutineAnnouncements,
  RoutineIdRequest,
  RoutineRejection,
  RoutineView,
  UpdateRoutineRequest,
} from '../routine/routine.domain';
import type { SaveStatus, SaveTiming } from '../task-editor/task-editor.domain';
import type { TaskEditorApiInterface } from '../task-editor/task-editor-api.domain';
import type { Task, TaskRejection } from '../task/task.domain';
import type { CreateTaskInput } from '../task/task-create.domain';
import type { CreatedTaskInput, CreatedTaskProblem } from './created-task.domain';
import type { KeptRoutineDraft } from './routine-draft-changes.domain';
import type { RoutineHistoryEntry, RoutineRecordedChange } from './routine-editor-history.domain';
import type { TaskApiInterface } from '../task-screen/task-screen.domain';

export type EntryContent = { task: Task } | { routine: Routine } | { view: RoutineView };

export type EntryDraft = EntryContent & { key: string };

export interface RoutineDraft extends ListDraft<EntryDraft>, RoutineAnnouncements {}

export interface RoutineDraftChange extends ListDraftChange<EntryDraft>, RoutineAnnouncements {}

export type RoutineEditorRejection =
  RoutineRejection | 'notFound' | 'entryMissing' | 'containsItself' | 'tooDeep' | 'routineLocked';

interface RoutineEditorRefusal {
  type: 'rejected';
  rejection: RoutineEditorRejection;
}

export type LoadRoutineResult = { type: 'loaded'; routine: Routine } | RoutineEditorRefusal;

export type SaveRoutineResult = { type: 'saved'; routine: Routine } | RoutineEditorRefusal;

export type ArchiveRoutineResult = { type: 'saved'; routine: Routine } | RoutineEditorRefusal;

export type UnconfirmedRoutineChange = 'archive' | 'restore';

export interface RoutineEditorApiInterface {
  listRoutines(signal: AbortSignal): Promise<Routine[]>;
  listRoutineViews(signal: AbortSignal): Promise<RoutineView[]>;
  getRoutine(request: RoutineIdRequest, signal: AbortSignal): Promise<LoadRoutineResult>;
  saveRoutine(request: UpdateRoutineRequest, signal: AbortSignal): Promise<SaveRoutineResult>;
  archiveRoutine(request: RoutineIdRequest, signal: AbortSignal): Promise<ArchiveRoutineResult>;
  restoreRoutine(request: RoutineIdRequest, signal: AbortSignal): Promise<ArchiveRoutineResult>;
}

type RoutineEditorTaskApiInterface = TaskApiInterface &
  Pick<TaskEditorApiInterface, 'saveTask' | 'restoreProgress'>;

export interface RoutineEditorApis {
  routineApi: RoutineEditorApiInterface;
  taskApi: RoutineEditorTaskApiInterface;
  dayAndTimeApi: DayAndTimeHistoryApiInterface;
}

export interface RoutineEditorEffects {
  createKey(): string;
  clearTaskTitle(): void;
  readNow(): string;
  readDeviceTimeZone(): string;
}

export type EntryMode = 'editing' | 'selecting';

export type TaskAddProblem =
  { type: 'refused'; rejection: TaskRejection } | { type: 'unconfirmed' };

export type RoutineEditorPhase = EditorPhase;

interface RoutineEditorStatus {
  phase: RoutineEditorPhase;
  saveStatus: SaveStatus;
  entryMode: EntryMode;
  isAddingTask: boolean;
  isLeaveBlocked: boolean;
  canUndo: boolean;
  canRedo: boolean;
}

export interface RoutineEditorContext extends EditorDrafts<RoutineDraft> {
  routineId: string;
  heldRoutine: Routine | null;
  tasks: Task[];
  routines: Routine[];
  views: RoutineView[];
  dayAndTimeHistory: DayAndTimeVersion[];
  nameError: string | null;
  entriesError: string | null;
  isArchived: boolean;
  rejection: RoutineEditorRejection | null;
  unconfirmedChange: UnconfirmedRoutineChange | null;
  taskTitleError: string | null;
  taskAddProblem: TaskAddProblem | null;
  unconfirmedTaskRequest: CreateTaskInput | null;
  selectedKeys: string[];
  undoEntries: RoutineHistoryEntry[];
  redoEntries: RoutineHistoryEntry[];
  createdTaskProblem: CreatedTaskProblem | null;
  retryCount: number;
  isLeaving: boolean;
  isTaskPending: boolean;
}

export type RoutineEditorEvent =
  | { type: 'retried' }
  | {
      type: 'loaded';
      routine: Routine;
      tasks: Task[];
      routines: Routine[];
      views: RoutineView[];
      dayAndTimeHistory: DayAndTimeVersion[];
    }
  | { type: 'loadRefused'; rejection: RoutineEditorRejection }
  | { type: 'loadFailed' }
  | { type: 'refreshed' }
  | {
      type: 'tasksRefreshed';
      tasks: Task[];
      routines: Routine[];
      views: RoutineView[];
      dayAndTimeHistory: DayAndTimeVersion[];
    }
  | { type: 'refreshFailed' }
  | { type: 'nameChanged'; name: string }
  | { type: 'announcementsChanged'; announcements: RoutineAnnouncements }
  | ({ type: 'draftRestored' } & KeptRoutineDraft)
  | { type: 'itemRefreshed'; routine: Routine }
  | {
      type: 'draftChanged';
      draft: RoutineDraft;
      timing: SaveTiming;
      recorded: RoutineRecordedChange | null;
    }
  | { type: 'undoRequested' }
  | { type: 'redoRequested' }
  | ({ type: 'createdTaskChangeRequested' } & CreatedTaskInput)
  | { type: 'createdTaskChangeSaved'; task: Task }
  | { type: 'createdTaskChangeFailed'; problem: CreatedTaskProblem }
  | { type: 'taskTitleChanged' }
  | { type: 'taskChosen'; task: Task }
  | { type: 'routineChosen'; routine: Routine }
  | { type: 'viewChosen'; view: RoutineView }
  | { type: 'newTaskRequested'; title: string; operationId: string }
  | { type: 'taskCreated'; task: Task }
  | { type: 'taskCreateRefused'; rejection: TaskRejection }
  | { type: 'taskCreateUnconfirmed'; request: CreateTaskInput }
  | EntryListEvent
  | { type: 'saved'; routine: Routine }
  | { type: 'saveRefused'; rejection: RoutineEditorRejection }
  | { type: 'saveUnconfirmed' }
  | { type: 'leaveRequested' }
  | { type: 'leaveCanceled' }
  | { type: 'changesDiscarded' }
  | { type: 'archiveRequested' }
  | { type: 'archiveCanceled' }
  | { type: 'archiveConfirmed' }
  | { type: 'restoreRequested' }
  | { type: 'archiveSaved'; routine: Routine }
  | { type: 'archiveRefused'; rejection: RoutineEditorRejection }
  | { type: 'archiveUnconfirmed'; change: UnconfirmedRoutineChange };

export type ChosenEntryEvent = Extract<
  RoutineEditorEvent,
  { type: 'taskChosen' | 'taskCreated' | 'routineChosen' | 'viewChosen' }
>;

export interface RoutineEditorMachineTypes {
  context: RoutineEditorContext;
  events: RoutineEditorEvent;
}

export interface RoutineEditorPieceInput {
  context: RoutineEditorContext;
  event: RoutineEditorEvent;
}

export interface RoutineEditorState
  extends
    RoutineEditorStatus,
    RoutineDraft,
    Pick<
      RoutineEditorContext,
      | 'tasks'
      | 'routines'
      | 'views'
      | 'dayAndTimeHistory'
      | 'nameError'
      | 'entriesError'
      | 'isArchived'
      | 'rejection'
      | 'unconfirmedChange'
      | 'taskTitleError'
      | 'taskAddProblem'
      | 'selectedKeys'
      | 'createdTaskProblem'
    > {}

export interface EntrySources {
  tasks: Task[];
  routines: Routine[];
  views: RoutineView[];
}

export interface MatchingEntriesInput extends EntrySources {
  text: string;
}
