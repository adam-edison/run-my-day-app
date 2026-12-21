import type { Task } from '../../../src/task/task.domain';
import { toTask } from './group-task';

export function toTabata(
  groups: Task['groups'],
  stepGroups: { id: string; title: string; groupId: string | null }[]
): Task {
  const task = toTask(groups);
  const [step] = task.steps;
  return { ...task, steps: stepGroups.map(fields => ({ ...step!, ...fields })) };
}
