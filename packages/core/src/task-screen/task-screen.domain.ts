import type { ListScreenPhase } from '../list-screen/list-screen.domain';
import type { CreateTaskRequest, Task, TaskRejection } from '../task/task.domain';

export type CreateTaskResult =
  { type: 'created'; task: Task } | { type: 'rejected'; rejection: TaskRejection };

export interface TaskApiInterface {
  listTasks(signal: AbortSignal): Promise<Task[]>;
  createTask(request: CreateTaskRequest, signal: AbortSignal): Promise<CreateTaskResult>;
}

export interface TaskScreenEffects {
  clearTitle(): void;
}

export interface TaskScreenState {
  phase: ListScreenPhase;
  tasks: Task[];
  title: string;
  titleError: string | null;
  saveRejection: TaskRejection | null;
}
