import type { Task } from './task.domain';

export function hasDueForRepeat({ due, repeat }: Pick<Task, 'due' | 'repeat'>): boolean {
  return repeat === null || due !== null;
}

export function withRepeatStart<Changes extends Pick<Task, 'due' | 'repeat'>>(
  changes: Changes
): Changes {
  const { due, repeat } = changes;

  if (repeat === null || due === null || repeat.startDate !== '') {
    return changes;
  }

  return { ...changes, repeat: { ...repeat, startDate: due.date } };
}
