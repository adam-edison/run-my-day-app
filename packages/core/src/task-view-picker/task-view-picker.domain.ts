import type { ActorRefFrom, SnapshotFrom } from 'xstate';

import type { DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import type { Label } from '../label/label.domain';
import type { SkippedTask } from '../skipped-task/skipped-task.domain';
import type { Task } from '../task/task.domain';
import type {
  CreateTaskViewRequest,
  DeleteTaskViewRequest,
  ManualOrderRequest,
  OrderedTaskViewQuery,
  PlacedTask,
  RenameTaskViewRequest,
  TaskMove,
  TaskView,
  TaskViewLimit,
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
  createTaskView(request: CreateTaskViewRequest, signal: AbortSignal): Promise<TaskView>;
  updateTaskView(request: UpdateTaskViewRequest, signal: AbortSignal): Promise<TaskViewSaveResult>;
  renameTaskView(request: RenameTaskViewRequest, signal: AbortSignal): Promise<TaskViewSaveResult>;
  deleteTaskView(request: DeleteTaskViewRequest, signal: AbortSignal): Promise<void>;
  saveManualOrder(request: ManualOrderRequest, signal: AbortSignal): Promise<TaskViewSaveResult>;
  addToManualOrder(request: ManualOrderRequest, signal: AbortSignal): Promise<TaskViewSaveResult>;
}

export type TaskViewSaveResult = { type: 'saved'; view: TaskView } | { type: 'missing' };

export interface TaskViewOrderChange {
  type: 'saveManualOrder' | 'addToManualOrder';
  request: ManualOrderRequest;
}

export interface TaskViewOrderQuestion {
  lastOrder: string[];
  screenOrder: string[];
}

export interface TaskViewPickerContext {
  taskViews: TaskView[];
  labels: Label[];
  chosenViewId: string | null;
  draft: TaskViewQuery | null;
  openedQuery: TaskViewQuery | null;
  openedOrder: string[];
  keptOrder: string[];
  unsavedOrders: TaskViewOrderChange[];
  orderQuestion: TaskViewOrderQuestion | null;
  unsavedView: UpdateTaskViewRequest | null;
  search: string;
  find: string;
  isSaveOpen: boolean;
  saveName: string;
  saveProblems: TaskViewSaveProblem[];
  hasSaveFailed: boolean;
  renamingViewId: string | null;
  renameName: string;
  keptRename: { viewId: string; name: string } | null;
  renameProblem: string | null;
  hasRenameFailed: boolean;
  isRenamedViewMissing: boolean;
  deletingViewId: string | null;
  hasDeleteFailed: boolean;
  isDeletedElsewhere: boolean;
}

export type KnownViewsInput = Pick<TaskViewPickerContext, 'taskViews' | 'labels'>;

export interface TaskViewSaveProblem {
  field: 'name' | 'filter';
  message: string;
}

export type TaskViewPickerEvent =
  | { type: 'loaded'; taskViews: TaskView[] }
  | { type: 'loadFailed' }
  | { type: 'labelsLoaded'; labels: Label[] }
  | { type: 'refreshed' }
  | { type: 'viewChosen'; id: string | null }
  | { type: 'searched'; search: string }
  | { type: 'viewsFound'; find: string }
  | { type: 'filterEdited'; edit: TaskViewFilterEdit }
  | { type: 'sortsEdited'; edit: TaskViewSortEdit }
  | { type: 'limitEdited'; limit: TaskViewLimit | null }
  | { type: 'draftChanged' }
  | { type: 'manualChosen'; shownTasks: PlacedTask[] }
  | { type: 'lastOrderUsed' }
  | { type: 'screenOrderUsed' }
  | { type: 'manualCanceled' }
  | { type: 'taskMoved'; move: TaskMove }
  | { type: 'tasksJoined'; request: ManualOrderRequest }
  | { type: 'orderSaved' }
  | { type: 'orderMissing' }
  | { type: 'orderSaveFailed' }
  | { type: 'viewReset' }
  | { type: 'editRestored'; edit: KeptTaskViewEdit }
  | { type: 'viewAutosaved'; view: TaskView }
  | { type: 'saveRefused' }
  | { type: 'pageHidden' }
  | { type: 'autosaveFailed' }
  | { type: 'autosaveMissing' }
  | { type: 'saveOpened' }
  | { type: 'saveClosed' }
  | { type: 'saveNameChanged'; name: string }
  | { type: 'saveRequested' }
  | { type: 'viewCreated'; view: TaskView }
  | { type: 'saveFailed' }
  | { type: 'renameOpened'; id: string }
  | { type: 'renameClosed' }
  | { type: 'renameLeft' }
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
  manualOrder?: string[];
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

export type TaskViewPickerPhase = 'loading' | 'reloading' | 'loadFailed' | 'ready';

export type TaskViewSaveStatus = 'saved' | 'saving' | 'invalid' | 'refused';

export const taskViewSaveDelayMilliseconds = 1000;

export interface PickedTasksInput<PickedTask extends Task> {
  tasks: PickedTask[];
  view: OrderedTaskViewQuery | null;
  search: string;
  routineTaskIds: string[];
  skippedTasks: SkippedTask[];
  labels: Label[];
  dayAndTimeHistory: DayAndTimeVersion[];
  deviceTimeZone: string;
  now: string;
}

export interface ShownTaskViewQuery {
  isQueried: boolean;
  query: OrderedTaskViewQuery & { id: string | null };
}

export interface TaskViewChoice {
  id: string;
  name: string;
  count: number;
}

export const initialTaskViewPickerContext: TaskViewPickerContext = {
  taskViews: [],
  labels: [],
  chosenViewId: null,
  draft: null,
  openedQuery: null,
  openedOrder: [],
  keptOrder: [],
  unsavedOrders: [],
  orderQuestion: null,
  unsavedView: null,
  search: '',
  find: '',
  isSaveOpen: false,
  saveName: '',
  saveProblems: [],
  hasSaveFailed: false,
  renamingViewId: null,
  renameName: '',
  keptRename: null,
  renameProblem: null,
  hasRenameFailed: false,
  isRenamedViewMissing: false,
  deletingViewId: null,
  hasDeleteFailed: false,
  isDeletedElsewhere: false,
};
