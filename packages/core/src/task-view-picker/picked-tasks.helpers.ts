import { assertEvent } from 'xstate';

import { toDayAndTimeHistory } from '../day-and-time/user-date.helpers';
import type { Task } from '../task/task.domain';
import {
  emptyTaskViewFilter,
  type TaskView,
  type TaskViewQuery,
} from '../task-view/task-view.domain';
import { toFinishedFilter } from '../task-view-builder/finished-filter.helpers';
import { toTaskViewTasks } from '../task-view/task-view-tasks.helpers';
import type {
  PickedTasksInput,
  TaskViewChoice,
  ShownTaskViewQuery,
  TaskViewPickerContext,
  TaskViewPickerPieceInput,
} from './task-view-picker.domain';

export function toPickedTasks<PickedTask extends Task>(
  input: PickedTasksInput<PickedTask>
): PickedTask[] {
  const viewTasks = toViewTasks(input);
  return toSearchedTasks(viewTasks, input.search);
}

export function toDraftQuery({
  draft,
  taskViews,
  chosenViewId,
}: TaskViewPickerContext): TaskViewQuery {
  const chosenView = taskViews.find(view => view.id === chosenViewId);
  const { filter, sorts } = draft ?? chosenView ?? { filter: emptyTaskViewFilter, sorts: [] };
  return { filter, sorts };
}

export function toChosenView({ context, event }: TaskViewPickerPieceInput) {
  assertEvent(event, 'viewChosen');
  const view = context.taskViews.find(item => item.id === event.id);
  const openedQuery = view === undefined ? null : { filter: view.filter, sorts: view.sorts };
  return { chosenViewId: event.id, draft: null, openedQuery, isDeletedElsewhere: false };
}

export function isChosenViewSaved({ taskViews, chosenViewId }: TaskViewPickerContext): boolean {
  return taskViews.some(view => view.id === chosenViewId);
}

export function isSameQuery(first: TaskViewQuery, second: TaskViewQuery): boolean {
  return toQueryText(first) === toQueryText(second);
}

export function toShownQuery(context: TaskViewPickerContext): ShownTaskViewQuery {
  const { filter, sorts } = toDraftQuery(context);
  const finishedFilter = toFinishedFilter(filter);
  const isChosen = context.taskViews.some(view => view.id === context.chosenViewId);
  const isEmpty = finishedFilter.conditions.length === 0 && sorts.length === 0;
  return { isQueried: isChosen || !isEmpty, query: { filter: finishedFilter, sorts } };
}

export function toTaskViewChoices<PickedTask extends Task>(
  views: TaskView[],
  input: PickedTasksInput<PickedTask>
): TaskViewChoice[] {
  return views.map(view => {
    const viewTasks = toViewTasks({ ...input, view });
    return { id: view.id, name: view.name, count: viewTasks.length };
  });
}

export function toFoundChoices(choices: TaskViewChoice[], find: string): TaskViewChoice[] {
  const text = find.trim().toLocaleLowerCase();
  return choices.filter(choice => choice.name.toLocaleLowerCase().includes(text));
}

function toViewTasks<PickedTask extends Task>({
  tasks,
  view,
  routineTaskIds,
  dayAndTimeHistory,
  deviceTimeZone,
  now,
}: PickedTasksInput<PickedTask>): PickedTask[] {
  if (view === null) {
    return tasks;
  }

  const history = toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone);
  const context = { history, now, routineTaskIds: new Set(routineTaskIds) };
  return toTaskViewTasks(view, tasks, context);
}

function toSearchedTasks<SearchedTask extends Task>(
  tasks: SearchedTask[],
  search: string
): SearchedTask[] {
  const text = search.trim().toLocaleLowerCase();
  return tasks.filter(task => {
    const titles = [task.title, ...task.steps.map(step => step.title)];
    return titles.some(title => title.toLocaleLowerCase().includes(text));
  });
}

function toQueryText(query: TaskViewQuery): string {
  return JSON.stringify(query, toSortedKeys);
}

function toSortedKeys(_key: string, value: unknown): unknown {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return value;
  }

  const entries = Object.entries(value);
  entries.sort(([first], [second]) => first.localeCompare(second));
  return Object.fromEntries(entries);
}
