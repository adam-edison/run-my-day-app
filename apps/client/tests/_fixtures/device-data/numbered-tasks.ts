import type { Task } from '@run-my-day/core/task';

import { toOneStepTask } from '../task/one-step-task';

export function toNumberedTasks(count: number): Task[] {
  return Array.from({ length: count }, (_, index) => {
    const number = String(index + 1).padStart(4, '0');
    return toOneStepTask(`task-${number}`, `Task ${number}`, 'ready');
  });
}
