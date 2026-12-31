import type { Task } from './task.domain';

export interface CompletedTask {
  before: Task;
  completed: Task;
  isExtra?: true | undefined;
}
