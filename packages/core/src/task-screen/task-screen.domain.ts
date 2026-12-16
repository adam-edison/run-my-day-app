import type { DayAndTimeHistory, DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import type { DueStatus, Task, TaskRejection } from '../task/task.domain';
import type {
  CreateTaskRequest,
  TaskCreateApiInterface,
  TaskSaveEvent,
} from '../task/task-create.domain';

export interface TaskApiInterface extends TaskCreateApiInterface {
  listTasks(signal: AbortSignal): Promise<Task[]>;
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
  calendarToday: string;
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
  unconfirmedRequest: CreateTaskRequest | null;
  refreshPending: boolean;
}

export type TaskScreenEvent =
  | { type: 'titleChanged' }
  | { type: 'submitted'; title: string; operationId: string }
  | { type: 'refreshed' }
  | { type: 'loaded'; tasks: Task[]; dayAndTimeHistory: DayAndTimeVersion[] }
  | { type: 'loadFailed' }
  | TaskSaveEvent;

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
  unconfirmedRequest: null,
  titleError: null,
  saveRejection: null,
  refreshPending: false,
};
