import { formatEstimate, toTaskEstimateSeconds } from '../task/task-estimate.helpers';
import type { Task } from '../task/task.domain';
import { toShortDayTitle } from './plan-text.helpers';
import type { PlanRow } from './task-view-plan.domain';

export function toTotalSeconds(tasks: Task[]): number {
  const estimates = tasks.map(task => toTaskEstimateSeconds(task.steps, task.groups));
  return estimates.reduce((total, seconds) => total + seconds, 0);
}

export function toSectionTitle(title: string, tasks: Task[]): string {
  return tasks.length === 0 ? title : `${title} · ${toTotalText(tasks)}`;
}

export function toDayRow(task: Task): PlanRow {
  return { id: task.id, title: task.title, detail: toTotalText([task]) };
}

export function toMonthRow({ id, title }: Task, count: number, day: string): PlanRow {
  return { id, title, detail: count === 1 ? toShortDayTitle(day) : `${count} times` };
}

function toTotalText(tasks: Task[]): string {
  const seconds = toTotalSeconds(tasks);
  return formatEstimate(seconds);
}
