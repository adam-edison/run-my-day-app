import type { ActorRefFrom, SnapshotFrom } from 'xstate';

import type { DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import type { Task } from '../task/task.domain';
import type {
  CreateTaskViewRequest,
  TaskView,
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
}

export type TaskViewSaveResult = { type: 'saved'; view: TaskView } | { type: 'refused' };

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
  | { type: 'saveOpened' }
  | { type: 'saveClosed' }
  | { type: 'saveNameChanged'; name: string }
  | { type: 'saveRequested' }
  | { type: 'viewCreated'; view: TaskView }
  | { type: 'viewSaved'; view: TaskView }
  | { type: 'saveFailed' };

export interface TaskViewPickerMachineTypes {
  context: TaskViewPickerContext;
  events: TaskViewPickerEvent;
}

export interface KeptTaskViewEdit {
  viewId: string | null;
  draft: TaskViewQuery | null;
  saveName: string;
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
};
