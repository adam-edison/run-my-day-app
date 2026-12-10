import type { CreateTaskRequest, Task } from '../task/task.domain';

export type TaskRejection = 'invalidTitle' | 'unauthorized' | 'forbidden';

export type CreateTaskResult = { task: Task } | { rejection: TaskRejection };

export interface TaskApiInterface {
  listTasks(signal: AbortSignal): Promise<Task[]>;
  createTask(request: CreateTaskRequest, signal: AbortSignal): Promise<CreateTaskResult>;
}

export interface TaskScreenActors {
  loadTasks(signal: AbortSignal): Promise<Task[]>;
  createTask(request: CreateTaskRequest, signal: AbortSignal): Promise<CreateTaskResult>;
}

type TaskScreenPhase = 'loading' | 'loadFailed' | 'ready' | 'saving' | 'saveUnconfirmed';

interface TaskScreenContents {
  tasks: Task[];
  title: string;
  titleError: string | null;
  saveRejection: TaskRejection | null;
}

export interface TaskScreenState extends TaskScreenContents {
  phase: TaskScreenPhase;
}

type TaskScreenEvent =
  { type: 'titleChanged'; title: string } | { type: 'submitted' } | { type: 'refreshed' };

export interface TaskScreenStore {
  send(event: TaskScreenEvent): void;
  getSnapshot(): TaskScreenState;
  subscribe(listener: () => void): () => void;
}

export interface TaskScreenMachineTypes {
  context: TaskScreenContents;
  events: TaskScreenEvent | { type: 'titleValidated'; request: CreateTaskRequest };
}

export const initialTaskScreenContents: TaskScreenContents = {
  tasks: [],
  title: '',
  titleError: null,
  saveRejection: null,
};
