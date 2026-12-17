import type { DayAndTimeHistory, DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import type { NewTaskDraft, NewTaskErrors } from '../task/new-task.domain';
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
  lastDoneText: string | null;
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
  clearDraft(): void;
}

type TaskScreenPhase = 'loading' | 'loadFailed' | 'ready' | 'saving' | 'saveUnconfirmed';

interface TaskScreenContents extends NewTaskErrors {
  tasks: Task[];
  dayAndTimeHistory: DayAndTimeVersion[];
  saveRejection: TaskRejection | null;
}

export interface TaskScreenState extends TaskScreenContents {
  phase: TaskScreenPhase;
  draft: NewTaskDraft;
}

export interface TaskScreenContext extends TaskScreenContents {
  request: CreateTaskRequest;
  unconfirmedRequest: CreateTaskRequest | null;
  refreshPending: boolean;
}

export type TaskScreenEvent =
  | { type: 'draftChanged' }
  | { type: 'submitted'; draft: NewTaskDraft; operationId?: string }
  | { type: 'refreshed' }
  | { type: 'loaded'; tasks: Task[]; dayAndTimeHistory: DayAndTimeVersion[] }
  | { type: 'loadFailed' }
  | { type: 'taskReviewed'; task: Task }
  | { type: 'taskGone'; id: string }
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
  request: { title: '', status: 'inbox', priority: 'none', due: null, repeat: null },
  unconfirmedRequest: null,
  titleError: null,
  dueError: null,
  saveRejection: null,
  refreshPending: false,
};
