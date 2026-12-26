import type { DayAndTimeHistory, DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import type { DueStatus, Task } from '../task/task.domain';
import type { TaskCreateApiInterface } from '../task/task-create.domain';

export interface TaskApiInterface extends TaskCreateApiInterface {
  listTasks(signal: AbortSignal): Promise<Task[]>;
}

export interface TaskListItem extends Task {
  dueStatus: DueStatus | null;
  dueText: string | null;
  repeatText: string | null;
  repeatEndText: string;
}

export interface TaskListItemsInput {
  tasks: Task[];
  dayAndTimeHistory: DayAndTimeVersion[];
  deviceTimeZone: string;
  now: string;
}

export interface TaskListMoment {
  history: DayAndTimeHistory;
  now: string;
  calendarToday: string;
}

type TaskScreenPhase = 'loading' | 'loadFailed' | 'ready';

export interface TaskScreenContext {
  tasks: Task[];
  dayAndTimeHistory: DayAndTimeVersion[];
}

export interface TaskScreenState extends TaskScreenContext {
  phase: TaskScreenPhase;
}

export type TaskScreenEvent =
  | { type: 'refreshed' }
  | { type: 'loaded'; tasks: Task[]; dayAndTimeHistory: DayAndTimeVersion[] }
  | { type: 'loadFailed' };

export interface TaskScreenMachineTypes {
  context: TaskScreenContext;
  events: TaskScreenEvent;
}

export interface TaskScreenPieceInput {
  event: TaskScreenEvent;
}

export const initialTaskScreenContents: TaskScreenContext = { tasks: [], dayAndTimeHistory: [] };
