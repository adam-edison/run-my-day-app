import type { Task } from '../../../src/task/task';
import { toCleanKitchen } from '../task/task-completion';
import type { KeptTasksFake } from './kept-tasks';

const { id: dishwasherId } = toCleanKitchen();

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
