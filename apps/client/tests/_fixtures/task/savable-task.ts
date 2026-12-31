import type { Task } from '@run-my-day/core/task';

import { toOneStepTask } from './one-step-task';

export function toSavableTask(title: string, status: 'ready' | 'done'): Task {
  const task = toOneStepTask('a', title, status);
  const steps = task.steps.map(step => ({ ...step, id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f' }));
  return { ...task, steps };
}
