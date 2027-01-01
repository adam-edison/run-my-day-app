import { Temporal } from 'temporal-polyfill';

import { toDayAndTimeHistory, toUserDate, toVersionAt } from '../day-and-time/user-date.helpers';
import { toSkippedTaskMap } from '../skipped-task/skipped-task.helpers';
import type { TaskViewContext } from '../task-view/task-view.domain';
import type { PlanMoment, TaskViewPlanInput } from './task-view-plan.domain';

export function toPlanMoment({
  dayAndTimeHistory,
  deviceTimeZone,
  now,
  routineTaskIds,
  skippedTasks,
  labels,
}: TaskViewPlanInput): PlanMoment {
  const history = toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone);
  const { timeZone, dayStartsAt, firstDayOfWeek } = toVersionAt(history, now);
  return {
    history,
    now,
    routineTaskIds: new Set(routineTaskIds),
    skippedTasks: toSkippedTaskMap(skippedTasks),
    labels,
    today: toUserDate(history, now),
    timeZone,
    dayStartsAt,
    firstDayOfWeek,
  };
}

export function toContextOnDay(moment: PlanMoment, day: string): TaskViewContext {
  const { today, timeZone, dayStartsAt } = moment;

  if (day === today) {
    return moment;
  }

  const plainTime = Temporal.PlainTime.from(dayStartsAt);
  const dayStart = Temporal.PlainDate.from(day).toZonedDateTime({ timeZone, plainTime });
  return { ...moment, now: dayStart.toInstant().toString() };
}
