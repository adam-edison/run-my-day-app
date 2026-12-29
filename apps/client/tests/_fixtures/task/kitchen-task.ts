import type { Task } from '@run-my-day/core/task';

import { toOneStepTask } from './one-step-task';

export function toKitchenTask(): Task {
  const task = toOneStepTask('2f6d8b1a-4c3e-4d5f-8a7b-9c0d1e2f3a4b', 'Clean kitchen', 'ready');
  const names = [
    { id: '3a7e9c2b-5d4f-4e6a-9b8c-0d1e2f3a4b5c', title: 'Dishes' },
    { id: '4b8f0d3c-6e5a-4f7b-8c9d-1e2f3a4b5c6d', title: 'Counters' },
  ];
  const steps = names.flatMap(name => task.steps.map(step => ({ ...step, ...name })));
  return { ...task, steps };
}
