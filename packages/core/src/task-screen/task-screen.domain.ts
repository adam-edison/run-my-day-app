import type { DayAndTimeHistory, DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import type { DayAndTimeApiInterface } from '../day-and-time-screen/day-and-time-screen.domain';
import type { CreateTaskRequest, DueStatus, Task, TaskRejection } from '../task/task.domain';

export type CreateTaskResult =
  { type: 'created'; task: Task } | { type: 'rejected'; rejection: TaskRejection };

export interface TaskApiInterface {
  listTasks(signal: AbortSignal): Promise<Task[]>;
  createTask(request: CreateTaskRequest, signal: AbortSignal): Promise<CreateTaskResult>;
}

export interface TaskListItem extends Task {
  dueStatus: DueStatus | null;
  dueText: string | null;
  repeatText: string | null;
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
  today: string;
}

export interface TaskScreenEffects {
  clearTitle(): void;
}

type TaskScreenPhase = 'loading' | 'loadFailed' | 'ready' | 'saving' | 'saveUnconfirmed';

interface TaskScreenContents {
  tasks: Task[];
  dayAndTimeHistory: DayAndTimeVersion[];
  titleError: string | null;
  saveRejection: TaskRejection | null;
}

export interface TaskScreenState extends TaskScreenContents {
  phase: TaskScreenPhase;
  title: string;
}

export interface TaskScreenContext extends TaskScreenContents {
  request: CreateTaskRequest;
  refreshPending: boolean;
}

export type TaskScreenEvent =
  | { type: 'titleChanged' }
  | { type: 'submitted'; title: string }
  | { type: 'refreshed' }
  | { type: 'loaded'; tasks: Task[]; dayAndTimeHistory: DayAndTimeVersion[] }
  | { type: 'loadFailed' }
  | { type: 'saved'; task: Task }
  | { type: 'saveRefused'; rejection: TaskRejection }
  | { type: 'saveUnconfirmed' };

export interface TaskScreenMachineTypes {
  context: TaskScreenContext;
  events: TaskScreenEvent;
}

export interface TaskScreenPieceInput {
  context: TaskScreenContext;
  event: TaskScreenEvent;
}

export const initialTaskScreenContents: TaskScreenContext = {
  tasks: [],
  dayAndTimeHistory: [],
  request: { title: '' },
  titleError: null,
  saveRejection: null,
  refreshPending: false,
};

export interface TaskScreenInput {
  taskApi: TaskApiInterface;
  dayAndTimeApi: DayAndTimeApiInterface;
  deviceTimeZone: string;
}
