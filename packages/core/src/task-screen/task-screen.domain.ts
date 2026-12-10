import type { CreateTaskRequest, Task } from '../contract/task.domain';

export interface TaskScreenConnection {
  listTasks: (signal: AbortSignal) => Promise<Task[]>;
  createTask: (request: CreateTaskRequest, signal: AbortSignal) => Promise<Task>;
}

type TaskScreenPhase = 'loading' | 'loadFailed' | 'ready' | 'saving' | 'saveUnconfirmed';

interface TaskScreenContents {
  tasks: Task[];
  title: string;
  titleError: string | null;
}

export interface TaskScreenState extends TaskScreenContents {
  phase: TaskScreenPhase;
}

type TaskScreenEvent =
  { type: 'titleChanged'; title: string } | { type: 'submitted' } | { type: 'refreshed' };

export interface TaskScreenActor {
  send: (event: TaskScreenEvent) => void;
  stop: () => void;
}

export interface TaskScreenActorInput {
  connection: TaskScreenConnection;
  onChange: (state: TaskScreenState) => void;
}

export interface TaskScreenMachineTypes {
  context: TaskScreenContents & { connection: TaskScreenConnection };
  input: TaskScreenConnection;
  events: TaskScreenEvent;
}

export interface SaveTaskInput {
  connection: TaskScreenConnection;
  request: CreateTaskRequest;
}

export const initialTaskScreenContents: TaskScreenContents = {
  tasks: [],
  title: '',
  titleError: null,
};
