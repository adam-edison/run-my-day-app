import type { ActorRefFrom, SnapshotFrom } from 'xstate';

import type { DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import type { NewTaskDraft } from '../task/new-task.domain';
import type { Task } from '../task/task.domain';
import type {
  CreateTaskViewRequest,
  TaskViewCondition,
  TaskViewGroup,
  TaskViewResolvedOperand,
  TaskViewValue,
  RenameTaskViewRequest,
  TaskView,
  TaskViewIdRequest,
  TaskViewQuery,
  UpdateTaskViewRequest,
} from '../task-view/task-view.domain';
import type {
  TaskViewFilterEdit,
  TaskViewSortEdit,
} from '../task-view-builder/task-view-builder.domain';
import type { createTaskViewPickerMachine } from './task-view-picker.machine';

export interface TaskViewApiInterface {
  listTaskViews(signal: AbortSignal): Promise<TaskView[]>;
  listRoutineTaskIds(signal: AbortSignal): Promise<string[]>;
  createTaskView(request: CreateTaskViewRequest, signal: AbortSignal): Promise<TaskView>;
  updateTaskView(request: UpdateTaskViewRequest, signal: AbortSignal): Promise<TaskViewSaveResult>;
  renameTaskView(request: RenameTaskViewRequest, signal: AbortSignal): Promise<TaskViewSaveResult>;
  deleteTaskView(request: TaskViewIdRequest, signal: AbortSignal): Promise<TaskViewDeleteResult>;
}

export type TaskViewSaveResult =
  { type: 'saved'; view: TaskView } | { type: 'missing' } | { type: 'refused' };

export type TaskViewDeleteResult = { type: 'deleted' } | { type: 'refused' };

export interface TaskViewPickerContext {
  taskViews: TaskView[];
  routineTaskIds: string[];
  chosenViewId: string | null;
  draft: TaskViewQuery | null;
  openedQuery: TaskViewQuery | null;
  unsavedView: UpdateTaskViewRequest | null;
  search: string;
  find: string;
  isSaveOpen: boolean;
  saveName: string;
  saveProblems: TaskViewSaveProblem[];
  hasSaveFailed: boolean;
  renamingViewId: string | null;
  renameName: string;
  renameProblem: string | null;
  hasRenameFailed: boolean;
  isRenamedViewMissing: boolean;
  deletingViewId: string | null;
  hasDeleteFailed: boolean;
  isDeletedElsewhere: boolean;
}

export interface TaskViewSaveProblem {
  field: 'name' | 'filter';
  message: string;
}

export type TaskViewPickerEvent =
  | { type: 'loaded'; taskViews: TaskView[]; routineTaskIds: string[] }
  | { type: 'loadFailed' }
  | { type: 'refreshed' }
  | { type: 'viewChosen'; id: string | null }
  | { type: 'searched'; search: string }
  | { type: 'viewsFound'; find: string }
  | { type: 'filterEdited'; edit: TaskViewFilterEdit }
  | { type: 'sortsEdited'; edit: TaskViewSortEdit }
  | { type: 'draftChanged' }
  | { type: 'viewReset' }
  | { type: 'editRestored'; edit: KeptTaskViewEdit }
  | { type: 'viewAutosaved'; view: TaskView }
  | { type: 'autosaveRefused' }
  | { type: 'autosaveFailed' }
  | { type: 'autosaveMissing' }
  | { type: 'saveOpened' }
  | { type: 'saveClosed' }
  | { type: 'saveNameChanged'; name: string }
  | { type: 'saveRequested' }
  | { type: 'viewCreated'; view: TaskView }
  | { type: 'viewSaved'; view: TaskView }
  | { type: 'saveFailed' }
  | { type: 'renameOpened'; id: string }
  | { type: 'renameClosed' }
  | { type: 'renameNameChanged'; name: string }
  | { type: 'renameRequested' }
  | { type: 'viewRenamed'; view: TaskView }
  | { type: 'renameMissing' }
  | { type: 'renameFailed' }
  | { type: 'deleteOpened'; id: string }
  | { type: 'deleteClosed' }
  | { type: 'deleteConfirmed' }
  | { type: 'viewDeleted' }
  | { type: 'deleteFailed' };

export interface TaskViewPickerMachineTypes {
  context: TaskViewPickerContext;
  events: TaskViewPickerEvent;
}

export interface KeptTaskViewEdit {
  viewId: string | null;
  draft: TaskViewQuery | null;
  saveName: string;
  renaming?: TaskViewRenameInput;
}

export interface TaskViewRenameInput {
  viewId: string;
  name: string;
}

export interface TaskViewPickerPieceInput {
  context: TaskViewPickerContext;
  event: TaskViewPickerEvent;
}

export type TaskViewPickerSnapshot = SnapshotFrom<ReturnType<typeof createTaskViewPickerMachine>>;

export type TaskViewPickerActorRef = ActorRefFrom<ReturnType<typeof createTaskViewPickerMachine>>;

export type TaskViewPickerPhase = 'loading' | 'loadFailed' | 'ready';

export type TaskViewSaveStatus = 'saved' | 'saving' | 'invalid' | 'retrying' | 'refused';

export const taskViewSaveDelayMilliseconds = 1000;

export const taskViewRetryDelayMilliseconds = 5000;

export interface TaskViewSaveInput {
  name: string;
  query: TaskViewQuery;
}

export interface TaskViewSaveRun {
  taskViewApi: TaskViewApiInterface;
  signal: AbortSignal;
  sendBack: (event: TaskViewPickerEvent) => void;
}

export interface PickedTasksInput<PickedTask extends Task> {
  tasks: PickedTask[];
  view: TaskViewQuery | null;
  search: string;
  routineTaskIds: string[];
  dayAndTimeHistory: DayAndTimeVersion[];
  deviceTimeZone: string;
  now: string;
}

export interface ShownTaskViewQuery {
  isQueried: boolean;
  query: TaskViewQuery;
}

export type BuiltInTaskView = Pick<TaskView, 'id' | 'name' | 'filter' | 'sorts'>;

export const inboxTaskView: BuiltInTaskView = {
  id: 'inbox',
  name: 'Inbox',
  filter: {
    type: 'group',
    match: 'all',
    conditions: [{ type: 'condition', property: 'status', operator: 'is', value: 'inbox' }],
  },
  sorts: [],
};

export const builtInTaskViews: BuiltInTaskView[] = [inboxTaskView];

export type NewTaskValues = Pick<NewTaskDraft, 'status' | 'priority' | 'due'>;

export type NewTaskValueField = keyof NewTaskValues;

export interface NewTaskValuesInput {
  filter: TaskViewGroup;
  defaults: NewTaskValues;
  today: string;
}

export interface NewTaskFieldInput {
  conditions: TaskViewCondition[];
  fallback: TaskViewValue;
  options: readonly string[] | null;
  today: string;
}

export interface NewTaskCandidateInput {
  operand: TaskViewResolvedOperand;
  options: readonly string[] | null;
  today: string;
}

export interface TaskViewChoice {
  id: string;
  name: string;
  count: number;
}

export const initialTaskViewPickerContext: TaskViewPickerContext = {
  taskViews: [],
  routineTaskIds: [],
  chosenViewId: null,
  draft: null,
  openedQuery: null,
  unsavedView: null,
  search: '',
  find: '',
  isSaveOpen: false,
  saveName: '',
  saveProblems: [],
  hasSaveFailed: false,
  renamingViewId: null,
  renameName: '',
  renameProblem: null,
  hasRenameFailed: false,
  isRenamedViewMissing: false,
  deletingViewId: null,
  hasDeleteFailed: false,
  isDeletedElsewhere: false,
};
