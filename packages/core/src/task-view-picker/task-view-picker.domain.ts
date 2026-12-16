import type { DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import type { Task } from '../task/task.domain';
import type { TaskView, TaskViewQuery } from '../task-view/task-view.domain';
import type {
  TaskViewFilterEdit,
  TaskViewSortEdit,
} from '../task-view-builder/task-view-builder.domain';

export interface TaskViewApiInterface {
  listTaskViews(signal: AbortSignal): Promise<TaskView[]>;
  listRoutineTaskIds(signal: AbortSignal): Promise<string[]>;
}

export interface TaskViewPickerContext {
  taskViews: TaskView[];
  routineTaskIds: string[];
  chosenViewId: string | null;
  draft: TaskViewQuery | null;
  search: string;
  find: string;
}

export type TaskViewPickerEvent =
  | { type: 'loaded'; taskViews: TaskView[]; routineTaskIds: string[] }
  | { type: 'loadFailed' }
  | { type: 'refreshed' }
  | { type: 'viewChosen'; id: string | null }
  | { type: 'searched'; search: string }
  | { type: 'viewsFound'; find: string }
  | { type: 'filterEdited'; edit: TaskViewFilterEdit }
  | { type: 'sortsEdited'; edit: TaskViewSortEdit };

export interface TaskViewPickerMachineTypes {
  context: TaskViewPickerContext;
  events: TaskViewPickerEvent;
}

export type TaskViewPickerPhase = 'loading' | 'loadFailed' | 'ready';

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
  search: '',
  find: '',
};
