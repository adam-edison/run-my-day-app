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

export function toPlanSource(
  input: TaskViewPlanInput,
  { span, move }: Pick<PlanPlace, 'span' | 'move'>
): PlanSource {
  const moment = toPlanMoment(input);
  const range = toPlanRange({ span, move }, moment);
  return {
    span,
    move,
    view: input.view,
    moment,
    range,
    plannedTasks: toPlannedTasks(input, moment, range),
    anyDayTasks: toTasksWithoutDay(input, moment),
  };
}

export function toTaskViewPlanPage(source: PlanSource, chosenId: string | null): TaskViewPlanPage {
  const { span, move, moment, range, anyDayTasks } = source;
  return {
    title: toRangeTitle(range, span, moment.today),
    canMoveBack: move > 0,
    content: toContent(source, chosenId),
    anyDay: anyDayTasks.map(task => toDayRow(task, moment)),
  };
}

function toContent(source: PlanSource, chosenId: string | null): PlanContent {
  const { span, range } = source;

  if (span === 'month') {
    return toMonthContent(source, chosenId);
  }

  if (span === 'year') {
    return toYearContent(source, chosenId);
  }

  const days = toDaysOfRange(range);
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
