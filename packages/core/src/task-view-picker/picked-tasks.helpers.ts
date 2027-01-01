import { assertEvent } from 'xstate';

import { toDayAndTimeHistory } from '../day-and-time/user-date.helpers';
import { toSkippedTaskMap } from '../skipped-task/skipped-task.helpers';
import type { Task } from '../task/task.domain';
import {
  emptyTaskViewFilter,
  type OpenedOrder,
  type TaskView,
  type TaskViewQuery,
} from '../task-view/task-view.domain';
import { toFinishedFilter } from '../task-view-builder/finished-filter.helpers';
import { toTaskViewTasks, toUnarchivedTasks } from '../task-view/task-view-tasks.helpers';
import { toLabelView } from './label-views.helpers';
import { type BuiltInTaskView, builtInTaskViews } from './built-in-task-views.domain';
import type {
  KnownViewsInput,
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

export function toDraftQuery(context: TaskViewPickerContext): TaskViewQuery {
  const query = context.draft ?? toBaseQuery(context);
  return toQueryOfView(query);
}

export function toQueryOfView({ filter, sorts, limit = null }: TaskViewQuery): TaskViewQuery {
  return { filter, sorts, limit };
}

export function toKnownViews({ taskViews, labels }: KnownViewsInput): BuiltInTaskView[] {
  const labelViews = labels.map(toLabelView);
  return [...builtInTaskViews, ...taskViews, ...labelViews];
}

export function isKnownView(input: KnownViewsInput, id: string | null): boolean {
  return toKnownViews(input).some(view => view.id === id);
}

export function toChosenView({ context, event }: TaskViewPickerPieceInput) {
  assertEvent(event, 'viewChosen');
  const view = toKnownViews(context).find(item => item.id === event.id);
  const openedQuery = view === undefined ? null : toQueryOfView(view);
  return {
    chosenViewId: event.id,
    draft: null,
    openedQuery,
    openedOrder: toSavedOrder(context.taskViews, event.id),
    keptOrder: [],
    orderQuestion: null,
    isDeletedElsewhere: false,
  };
}

export function toSavedOrder(taskViews: TaskView[], id: string | null): string[] {
  const view = taskViews.find(item => item.id === id);
  return view?.manualOrder ?? [];
}

export function toManualOrder(context: TaskViewPickerContext): string[] {
  const { taskViews, chosenViewId, keptOrder } = context;
  return isChosenViewSaved(context) ? toSavedOrder(taskViews, chosenViewId) : keptOrder;
}

export function toOpenedOrder({ openedQuery, openedOrder }: TaskViewPickerContext): OpenedOrder {
  return { sorts: openedQuery?.sorts ?? [], manualOrder: openedOrder };
}

export function toBaseQuery(context: TaskViewPickerContext): TaskViewQuery {
  const view = toKnownViews(context).find(item => item.id === context.chosenViewId);
  return toQueryOfView(view ?? { filter: emptyTaskViewFilter, sorts: [] });
}

export function isChosenViewSaved({ taskViews, chosenViewId }: TaskViewPickerContext): boolean {
  return taskViews.some(view => view.id === chosenViewId);
}

export function isSameQuery(first: TaskViewQuery, second: TaskViewQuery): boolean {
  const [firstQuery, secondQuery] = [first, second].map(toQueryOfView);
  return toQueryText(firstQuery) === toQueryText(secondQuery);
}

export function toShownQuery(context: TaskViewPickerContext): ShownTaskViewQuery {
  const { filter, sorts, limit } = toDraftQuery(context);
  const finishedFilter = toFinishedFilter(filter);
  const isChosen = isKnownView(context, context.chosenViewId);
  const isEmpty = finishedFilter.conditions.length === 0 && sorts.length === 0;
  const query = {
    id: context.chosenViewId,
    filter: finishedFilter,
    sorts,
    limit,
    manualOrder: toManualOrder(context),
  };
  return { isQueried: isChosen || !isEmpty, query };
}

export function toTaskViewChoices<PickedTask extends Task>(
  views: BuiltInTaskView[],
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

export function toViewTasks<PickedTask extends Task>({
  tasks,
  view,
  routineTaskIds,
  skippedTasks,
  labels,
  dayAndTimeHistory,
  deviceTimeZone,
  now,
}: PickedTasksInput<PickedTask>): PickedTask[] {
  if (view === null) {
    return toUnarchivedTasks(tasks);
  }

  const history = toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone);
  const context = {
    history,
    now,
    routineTaskIds: new Set(routineTaskIds),
    skippedTasks: toSkippedTaskMap(skippedTasks),
    labels,
  };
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

function toQueryText(query: TaskViewQuery | undefined): string {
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
