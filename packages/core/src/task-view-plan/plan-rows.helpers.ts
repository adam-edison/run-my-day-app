import { formatEstimate, toCountText, toTaskEstimateSeconds } from '../task/task-estimate.helpers';
import type { Task } from '../task/task.domain';
import type { PlanRow } from './task-view-plan.domain';

export function toTotalSeconds(tasks: Task[]): number {
  const estimates = tasks.map(task => toTaskEstimateSeconds(task.steps, task.groups));
  return estimates.reduce((total, seconds) => total + seconds, 0);
}

export function toSectionTitle(title: string, tasks: Task[]): string {
  return tasks.length === 0 ? title : `${title} · ${toTotalText(tasks)}`;
}

export function toDayRow(task: Task): PlanRow {
  return { id: task.id, title: task.title, timesText: null, detail: toTotalText([task]) };
}

export function toMonthRow(task: Task, occurrences: Task[]): PlanRow {
  const { id, title } = task;
  const countText = toCountText(occurrences.length, 'time');
  const timesText =
    occurrences.length === 1 ? countText : `${countText}, ${toTotalText([task])} each`;
  return { id, title, timesText, detail: toTotalText(occurrences) };
}

function toTotalText(tasks: Task[]): string {
  const seconds = toTotalSeconds(tasks);
  return formatEstimate(seconds);
}
