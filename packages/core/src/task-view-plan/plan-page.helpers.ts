import { toShortDayName } from '../day-and-time/user-date.helpers';
import { toDayOfMonth } from '../task/due-picker.helpers';
import { toMonthContent, toYearContent } from './plan-cells.helpers';
import { toDaysOfRange, toPlanRange } from './plan-dates.helpers';
import { toPlanMoment } from './plan-moment.helpers';
import { toDayRow, toTotalSeconds } from './plan-rows.helpers';
import { toRangeTitle, toRoundedTimeText } from './plan-text.helpers';
import { toPlannedTasks, toTasksOnDay, toTasksWithoutDay } from './planned-tasks.helpers';
import type {
  PlanContent,
  PlanDay,
  PlanPlace,
  PlanSource,
  TaskViewPlanInput,
  TaskViewPlanPage,
} from './task-view-plan.domain';

export function toTaskViewPlanPage(input: TaskViewPlanInput, place: PlanPlace): TaskViewPlanPage {
  const moment = toPlanMoment(input);
  const range = toPlanRange(place, moment);
  const plannedTasks = toPlannedTasks(input, moment, range);
  const undated = toTasksWithoutDay(input, moment);
  return {
    title: toRangeTitle(range, place.span, moment.today),
    canMoveBack: place.move > 0,
    content: toContent({ view: input.view, moment, range, plannedTasks }, place),
    anyDay: undated.map(task => toDayRow(task, moment)),
  };
}

function toContent(source: PlanSource, { span, chosenId }: PlanPlace): PlanContent {
  if (span === 'month') {
    return toMonthContent(source, chosenId);
  }

  if (span === 'year') {
    return toYearContent(source, chosenId);
  }

  const days = toDaysOfRange(source.range);
  return { span, days: days.map(day => toPlanDay(source, day)) };
}

function toPlanDay(source: PlanSource, day: string): PlanDay {
  const { moment } = source;
  const tasks = toTasksOnDay(source, day);
  const seconds = toTotalSeconds(tasks);
  const isToday = day === moment.today;
  return {
    date: day,
    name: isToday ? 'Today' : toShortDayName(day),
    dayOfMonth: toDayOfMonth(day),
    timeText: tasks.length === 0 ? null : toRoundedTimeText(seconds),
    isToday,
    rows: tasks.map(task => toDayRow(task, moment)),
  };
}
