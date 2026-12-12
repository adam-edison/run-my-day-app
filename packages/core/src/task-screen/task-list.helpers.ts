import type { Task } from '../task/task.domain';

export function toShownTasks<ListedTask extends Pick<Task, 'status'>>(
  tasks: ListedTask[],
  areDoneAndCanceledShown: boolean
): ListedTask[] {
  if (areDoneAndCanceledShown) {
    return tasks;
  }

  return tasks.filter(task => task.status !== 'done' && task.status !== 'canceled');
}
