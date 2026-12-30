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
  const cells = days.map(toDayCell);
  return {
    span: 'month',
    weekdays: days.slice(0, daysPerWeek).map(toShortDayName),
    cells: toCells(cells, tasksByDay, { chosenId: chosenDay, today }),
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
  const cells = months.map(toMonthCell);
  return {
    span: 'year',
    cells: toCells(cells, tasksByMonth, { chosenId: chosenMonth, today: moment.today }),
    chosen: toMonthSection(source, chosenMonth),
  };
}

function toMonthSection({ view, moment, plannedTasks }: PlanSource, month: string): PlanSection {
  const inMonth = plannedTasks.filter(({ day }) => toMonthOfDay(day) === month);
  const occurrences = toTasksByKey(inMonth, ({ task }) => task.id);
  const daysByTask = inMonth.map(({ day, task }) => [task.id, day] as const);
  const lastDays = new Map(daysByTask);
  const firstTasks = [...occurrences.values()].flatMap(tasks => tasks.slice(0, 1));
  const sortedTasks = toSortedTasks(view, firstTasks, moment);
  const monthTasks = inMonth.map(({ task }) => task);
  const title = toMonthTitle(month);
  return {
    title: toSectionTitle(title, monthTasks),
    rows: sortedTasks.map(task => {
      const count = occurrences.get(task.id)?.length ?? 1;
      const lastDay = lastDays.get(task.id) ?? month;
      return toMonthRow(task, count, lastDay);
    }),
  };
}

function toDayCell(day: string): PlanCellSource {
  const dayOfMonth = toDayOfMonth(day);
  const name = dayOfMonth === 1 ? toShortDate(day) : String(dayOfMonth);
  return { id: day, name, title: toDayTitle(day) };
}

function toMonthCell(month: string): PlanCellSource {
  return { id: month, name: toMonthCellName(month), title: toMonthTitle(month) };
}

function toCells(
  sources: PlanCellSource[],
  tasksById: Map<string, Task[]>,
  { chosenId, today }: { chosenId: string; today: string }
): PlanCell[] {
  const cells = sources.map(source => {
    const tasks = tasksById.get(source.id) ?? [];
    return { ...source, hasTasks: tasks.length > 0, seconds: toTotalSeconds(tasks) };
  });
  const mostSeconds = Math.max(1, ...cells.map(cell => cell.seconds));
  return cells.map(({ id, name, title, hasTasks, seconds }) => ({
    id,
    name,
    label: `${title}, ${hasTasks ? formatEstimate(seconds) : 'no tasks'}`,
    timeText: hasTasks ? toCellTimeText(seconds) : null,
    shareOfBusiest: seconds / mostSeconds,
    isToday: id === today,
    isPast: id < today.slice(0, id.length),
    isChosen: id === chosenId,
  }));
}
