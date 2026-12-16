import type { Task } from '../task/task.domain';

export function toShownTasks<ListedTask extends Pick<Task, 'status'>>(
  tasks: ListedTask[],
  areDoneAndCanceledShown: boolean
): ListedTask[] {
  const reviewedTasks = tasks.filter(task => task.status !== 'inbox');

  if (areDoneAndCanceledShown) {
    return reviewedTasks;
  }

  return reviewedTasks.filter(task => task.status !== 'done' && task.status !== 'canceled');
}
