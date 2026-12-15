import type { DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import type { Step, Task } from '../task/task.domain';
import type { TaskView } from '../task-view/task-view.domain';

export interface TaskViewApiInterface {
  listTaskViews(signal: AbortSignal): Promise<TaskView[]>;
  listRoutineTaskIds(signal: AbortSignal): Promise<string[]>;
}

export interface TaskViewPickerContext {
  taskViews: TaskView[];
  routineTaskIds: string[];
  chosenViewId: string | null;
  search: string;
  find: string;
}

export type TaskViewPickerEvent =
  | { type: 'loaded'; taskViews: TaskView[]; routineTaskIds: string[] }
  | { type: 'loadFailed' }
  | { type: 'refreshed' }
  | { type: 'viewChosen'; id: string | null }
  | { type: 'searched'; search: string }
  | { type: 'viewsFound'; find: string };

export interface TaskViewPickerMachineTypes {
  context: TaskViewPickerContext;
  events: TaskViewPickerEvent;
}

export type TaskViewPickerPhase = 'loading' | 'loadFailed' | 'ready';

export interface PickedTasksInput<PickedTask extends Task> {
  tasks: PickedTask[];
  view: TaskView | null;
  search: string;
  routineTaskIds: string[];
  dayAndTimeHistory: DayAndTimeVersion[];
  deviceTimeZone: string;
  now: string;
}

export interface SearchableTask {
  title: string;
  steps: Pick<Step, 'title'>[];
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
  search: '',
  find: '',
};
