import type { Task } from '../../../src/task/task';
import { toCleanKitchen } from '../task/task-completion';
import type { KeptTasksFake } from './kept-tasks';

const { id: dishwasherId } = toCleanKitchen();

export const cleanerId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';

export const moment = {
  history: [
    {
      effectiveFrom: '2026-01-01T00:00:00.000Z',
      dayStartsAt: '04:00',
      timeZoneMode: 'fixed' as const,
      timeZone: 'UTC',
      firstDayOfWeek: 'monday' as const,
    },
  ],
  now: '2026-12-16T12:00:00.000Z',
  routines: [],
};

export const split = {
  type: 'split' as const,
  stepId: cleanerId,
  parts: [
    { title: 'Run the cleaner 1', estimateSeconds: 480 },
    { title: 'Run the cleaner 2', estimateSeconds: 420 },
  ],
};

export function toDishwasher(): Task {
  const [cleaner, ...others] = toCleanKitchen().steps;
  const steps = [{ ...cleaner!, title: 'Run the cleaner', estimateSeconds: 900 }, ...others];
  return toCleanKitchen({ steps });
}

export function changeDishwasher(taskApi: KeptTasksFake, change: (saved: Task) => Task): void {
  const saved = taskApi.readTask(dishwasherId);
  const changed = change(saved);
  taskApi.tasks.set(dishwasherId, changed);
}

export function readDishwasherSteps(taskApi: KeptTasksFake): [string, number][] {
  const { steps } = taskApi.readTask(dishwasherId);
  return steps.map(step => [step.title, step.estimateSeconds]);
}
