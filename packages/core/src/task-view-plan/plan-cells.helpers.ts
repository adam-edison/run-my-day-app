import { toShortDayName } from '../day-and-time/user-date.helpers';
import { toDayOfMonth, toMonthTitle } from '../task/due-picker.helpers';
import { formatEstimate } from '../task/task-estimate.helpers';
import type { Task } from '../task/task.domain';
import { toSortedTasks } from '../task-view/task-view-tasks.helpers';
import { toDaysOfRange, toMonthOfDay, toMonthsOfRange } from './plan-dates.helpers';
import { toDayRow, toMonthRow, toSectionTitle, toTotalSeconds } from './plan-rows.helpers';
import { toCellTimeText, toDayTitle, toMonthCellName, toShortDate } from './plan-text.helpers';
import { toTasksByKey, toTasksOnDay } from './planned-tasks.helpers';
import type {
  PlanCell,
  PlanCellName,
  PlanCellSource,
  PlanContent,
  PlanSection,
  PlanSource,
} from './task-view-plan.domain';

const daysPerWeek = 7;

export function toMonthContent(source: PlanSource, chosenId: string | null): PlanContent {
  const { moment, range, plannedTasks } = source;
  const { today } = moment;
  const days = toDaysOfRange(range);
  const firstChoice = days.includes(today) ? today : range.firstDay;
  const chosenDay = days.find(day => day === chosenId && day >= today) ?? firstChoice;
  const tasksByDay = toTasksByKey(plannedTasks, ({ day }) => day);
  const tasks = toTasksOnDay(source, chosenDay);
  const title = toDayTitle(chosenDay);
  const cells = days.map(toDayCell).map(cell => toTaskCell(cell, tasksByDay, today));
  return {
    span: 'month',
    weekdays: days.slice(0, daysPerWeek).map(toShortDayName),
    cells: toPlanCells(cells, { chosenId: chosenDay, today }),
    chosen: {
      title: toSectionTitle(title, tasks),
      rows: tasks.map(toDayRow),
    },
  };
}

export function toYearContent(source: PlanSource, chosenId: string | null): PlanContent {
  const { moment, range, plannedTasks } = source;
  const months = toMonthsOfRange(range);
  const chosenMonth = months.find(month => month === chosenId) ?? toMonthOfDay(range.firstDay);
  const tasksByMonth = toTasksByKey(plannedTasks, ({ day }) => toMonthOfDay(day));
  const { today } = moment;
  const cells = months.map(toMonthCell).map(cell => toTaskCell(cell, tasksByMonth, today));
  return {
    span: 'year',
    cells: toPlanCells(cells, { chosenId: chosenMonth, today }),
    chosen: toMonthSection(source, chosenMonth),
  };
}

export function toDayCell(day: string): PlanCellName {
  const dayOfMonth = toDayOfMonth(day);
  const name = dayOfMonth === 1 ? toShortDate(day) : String(dayOfMonth);
  return { id: day, name, title: toDayTitle(day) };
}

export function toPlanCells(
  sources: PlanCellSource[],
  { chosenId, today }: { chosenId: string; today: string }
): PlanCell[] {
  const mostSeconds = Math.max(1, ...sources.map(({ seconds }) => seconds ?? 0));
  return sources.map(({ id, name, title, detail, seconds, timeTone, isDisabled }) => ({
    id,
    name,
    label: detail === null ? title : `${title}, ${detail}`,
    timeText: seconds === null ? null : toCellTimeText(seconds),
    timeTone,
    shareOfBusiest: (seconds ?? 0) / mostSeconds,
    isToday: id === today,
    isDisabled,
    isChosen: id === chosenId,
  }));
}

function toMonthSection({ view, moment, plannedTasks }: PlanSource, month: string): PlanSection {
  const inMonth = plannedTasks.filter(({ day }) => toMonthOfDay(day) === month);
  const occurrences = toTasksByKey(inMonth, ({ task }) => task.id);
  const firstTasks = [...occurrences.values()].flatMap(tasks => tasks.slice(0, 1));
  const sortedTasks = toSortedTasks(view, firstTasks, moment);
  const monthTasks = inMonth.map(({ task }) => task);
  const title = toMonthTitle(month);
  return {
    title: toSectionTitle(title, monthTasks),
    rows: sortedTasks.map(task => {
      const taskOccurrences = occurrences.get(task.id) ?? [];
      return toMonthRow(task, taskOccurrences);
    }),
  };
}

function toMonthCell(month: string): PlanCellName {
  return { id: month, name: toMonthCellName(month), title: toMonthTitle(month) };
}

function toTaskCell(
  cell: PlanCellName,
  tasksById: Map<string, Task[]>,
  today: string
): PlanCellSource {
  const tasks = tasksById.get(cell.id) ?? [];
  const hasTasks = tasks.length > 0;
  const seconds = toTotalSeconds(tasks);
  return {
    ...cell,
    detail: hasTasks ? formatEstimate(seconds) : 'no tasks',
    seconds: hasTasks ? seconds : null,
    timeTone: 'strong',
    isDisabled: cell.id < today.slice(0, cell.id.length),
  };
}
