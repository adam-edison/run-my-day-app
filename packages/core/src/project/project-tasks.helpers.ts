import { toTaskEstimateSeconds } from '../task/task-estimate.helpers';
import { isTerminalStatus } from '../task/task-lock.helpers';
import type { Step } from '../task/task.domain';
import type { OrderedProject } from './project.domain';

export function isProjectTaskRunnable({ order, tasks }: OrderedProject, taskId: string): boolean {
  const index = tasks.findIndex(task => task.id === taskId);

  if (index === -1) {
    throw new Error('The project does not contain the task');
  }

  if (order === 'anyOrder') {
    return true;
  }

  const earlierTasks = tasks.slice(0, index);
  return earlierTasks.every(task => isTerminalStatus(task.status));
}

export function isProjectHidden(startDate: string | null, today: string): boolean {
  return startDate !== null && today < startDate;
}

export function toProjectEstimateSeconds(
  tasks: { steps: Pick<Step, 'estimateSeconds'>[] }[]
): number {
  return tasks.reduce((total, task) => total + toTaskEstimateSeconds(task.steps), 0);
}
