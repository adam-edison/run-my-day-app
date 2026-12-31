import { Temporal } from 'temporal-polyfill';

import { toNextOccurrence } from '../task/next-occurrence.helpers';
import { isRepeatComingDue } from '../task/repeat-coming-due.helpers';
import { isLockedStatus } from '../task/task-lock.helpers';
import type { Task } from '../task/task.domain';
import { toDueDay } from '../task-view/task-view-properties.helpers';
import { toMatchingTasks } from '../task-view/task-view-tasks.helpers';
import { toContextOnDay, toPlanMoment } from './plan-moment.helpers';
import type { PlanMoment, PlanSpan, TaskViewPlanInput } from './task-view-plan.domain';

const longestWeekGap = 7;

const longestMonthGap = 35;

const longestFirst: PlanSpan[] = ['year', 'month', 'week'];

export function toFittingSpan(input: TaskViewPlanInput): PlanSpan {
  const moment = toPlanMoment(input);
  const spans = input.tasks.flatMap(task => toSpansOfTask(task, input, moment));

  if (spans.length === 0) {
    return 'month';
  }

  return longestFirst.reduce((most, span) =>
    countSpan(spans, span) > countSpan(spans, most) ? span : most
  );
}

function countSpan(spans: PlanSpan[], span: PlanSpan): number {
  return spans.filter(one => one === span).length;
}

function toSpansOfTask(
  task: Task,
  { view }: Pick<TaskViewPlanInput, 'view'>,
  moment: PlanMoment
): PlanSpan[] {
  const { due, repeat, status } = task;

  if (due === null || repeat === null || isLockedStatus(status)) {
    return [];
  }

  const dueDay = toDueDay(due, moment);
  const day = dueDay < moment.today ? moment.today : dueDay;
  const context = toContextOnDay(moment, day);
  const isInView = toMatchingTasks(view.filter, [task], context).length > 0;

  if (!isInView || !isRepeatComingDue({ due, repeat })) {
    return [];
  }

  const { firstDayOfWeek } = moment;
  const input = { repeat, dueDate: due.date, today: due.date, firstDayOfWeek };
  const next = toNextOccurrence(input);
  return next.type === 'ended' ? [] : [toSpanOfGap(due.date, next.dueDate)];
}

function toSpanOfGap(dueDate: string, nextDate: string): PlanSpan {
  const { days } = Temporal.PlainDate.from(dueDate).until(nextDate, { largestUnit: 'days' });

  if (days <= longestWeekGap) {
    return 'week';
  }

  return days <= longestMonthGap ? 'month' : 'year';
}
