import type { CreateTaskRequest, Task } from '../task/task.domain';

export type TaskRejection = 'invalidTitle' | 'unauthorized' | 'forbidden';

export type CreateTaskResult =
  { type: 'created'; task: Task } | { type: 'rejected'; rejection: TaskRejection };

export interface TaskApiInterface {
  listTasks(signal: AbortSignal): Promise<Task[]>;
  createTask(request: CreateTaskRequest, signal: AbortSignal): Promise<CreateTaskResult>;
}

export interface TaskScreenEffects {
  clearTitle(): void;
}

type TaskScreenPhase = 'loading' | 'loadFailed' | 'ready' | 'saving' | 'saveUnconfirmed';

interface TaskScreenContents {
  tasks: Task[];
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
  | { type: 'loaded'; tasks: Task[] }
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
  request: { title: '' },
  titleError: null,
  saveRejection: null,
  refreshPending: false,
};
