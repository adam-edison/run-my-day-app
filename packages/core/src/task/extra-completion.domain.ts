import type { TaskUpdateMoment } from './task-edit.domain';
import type { Task } from './task.domain';

export interface CompletedTask {
  before: Task;
  completed: Task;
  isExtra?: true | undefined;
}

export type CompletionDay = Pick<TaskUpdateMoment, 'history' | 'now'>;
