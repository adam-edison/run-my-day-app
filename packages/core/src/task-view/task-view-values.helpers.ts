import type { ListSingleValue, ListValue } from '../list-query/list-query.domain';
import { toDueHere } from '../task/due-zone.helpers';
import { isLockedStatus } from '../task/task-lock.helpers';
import type { Task } from '../task/task.domain';
import { taskViewProperties } from './task-view-properties.helpers';
import type { TaskViewMoment } from './task-view.domain';
import type {
  StoredTaskViewProperty,
  TaskViewPropertyValues,
  TaskViewValues,
  TaskViewValuesMoment,
} from './task-view-values.domain';

export function toTaskViewValues(task: Task, valuesMoment: TaskViewValuesMoment): TaskViewValues {
  const { due, status } = task;
  const isMovingOn = due !== null && due.isOptional && !isLockedStatus(status);
  const moment: TaskViewMoment = {
    ...valuesMoment,
    routineTaskIds: new Set(),
    skippedTasks: new Map(),
  };
  const filterValues = toPropertyValues(property => {
    const value = taskViewProperties[property].read(task, moment);
    return toComparedValue(value);
  });
  const sortValues = toPropertyValues(property =>
    taskViewProperties[property].sortValue(task, moment)
  );
  return {
    searchText: toSearchText(task),
    staleAfter: isMovingOn ? toDueHere(due, moment).date : null,
    filterValues,
    sortValues,
  };
}

function toPropertyValues(
  toValue: (property: StoredTaskViewProperty) => ListSingleValue
): TaskViewPropertyValues {
  return {
    title: toValue('title'),
    status: toValue('status'),
    priority: toValue('priority'),
    category: toValue('category'),
    tags: toValue('tags'),
    due: toValue('due'),
    repeat: toValue('repeat'),
    estimate: toValue('estimate'),
    steps: toValue('steps'),
    createdAt: toValue('createdAt'),
  };
}

function toComparedValue(value: ListValue): ListSingleValue {
  if (Array.isArray(value)) {
    return value.length === 0 ? null : JSON.stringify(value);
  }

  return typeof value === 'string' ? value.toLocaleLowerCase() : value;
}

function toSearchText({ title, steps }: Task): string {
  const titles = [title, ...steps.map(step => step.title)];
  return titles.join('\n').toLocaleLowerCase();
}
