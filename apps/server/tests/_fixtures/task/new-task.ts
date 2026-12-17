import type { TaskStatus } from '@run-my-day/core/task';

import type { NewTask } from '../../../src/task/task.domain';

export function toNewTask(userId: string, title: string, status: TaskStatus): NewTask {
  const step = {
    title,
    estimateSeconds: 300,
    loopCount: 1,
    status: 'ready' as const,
    timeSpentSeconds: null,
  };
  return { userId, title, status, priority: 'none', due: null, repeat: null, steps: [step] };
}
