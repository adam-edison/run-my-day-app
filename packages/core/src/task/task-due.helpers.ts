import type { Task } from './task.domain';

export function hasDueForRepeat({ due, repeat }: Pick<Task, 'due' | 'repeat'>): boolean {
  return repeat === null || due !== null;
}
