import { toDueStatus } from '../task/due-status.helpers';
import { toRowDueText } from '../task/due-text.helpers';
import { formatEstimate, toTaskEstimateSeconds } from '../task/task-estimate.helpers';
import type { Task } from '../task/task.domain';
import { toDueDay } from '../task-view/task-view-properties.helpers';
import { toShortDayTitle } from './plan-text.helpers';
import type { PlanMoment, PlanRow } from './task-view-plan.domain';

export function toTotalSeconds(tasks: Task[]): number {
  const estimates = tasks.map(task => toTaskEstimateSeconds(task.steps, task.groups));
  return estimates.reduce((total, seconds) => total + seconds, 0);
}

export function toTotalText(tasks: Task[]): string {
  const seconds = toTotalSeconds(tasks);
  return formatEstimate(seconds);
}

export function toSectionTitle(title: string, tasks: Task[]): string {
  return tasks.length === 0 ? title : `${title} · ${toTotalText(tasks)}`;
}

export function toDayRow(task: Task, moment: PlanMoment): PlanRow {
  const detail = toTotalText([task]);
  return toRow(task, detail, moment);
}

export function toMonthRow(task: Task, count: number, moment: PlanMoment): PlanRow {
  const { id, title, due } = task;

  if (count > 1 || due === null) {
    return { id, title, detail: `${count} times`, isOverdue: false };
  }

  const day = toDueDay(due, moment);
  const detail = toShortDayTitle(day);
  return toRow(task, detail, moment);
}

function toRow({ id, title, due }: Task, detail: string, moment: PlanMoment): PlanRow {
  const { history, now, today, dayStartsAt } = moment;

  if (due === null || toDueStatus({ due, history, now }) !== 'overdue') {
    return { id, title, detail, isOverdue: false };
  }

  return { id, title, detail: toRowDueText({ due, today, dayStartsAt }), isOverdue: true };
}
