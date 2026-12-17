import { newTaskStatusSchema } from '../task/new-task.domain';
import { taskPrioritySchema } from '../task/task-priority.domain';
import { taskViewOperators } from '../task-view/task-view-operators.helpers';
import { resolveTaskViewOperand } from '../task-view/task-view-tasks.helpers';
import type {
  TaskViewCondition,
  TaskViewGroup,
  TaskViewProperty,
  TaskViewValue,
} from '../task-view/task-view.domain';
import type {
  NewTaskOptionInput,
  NewTaskValues,
  NewTaskValuesInput,
} from './task-view-picker.domain';

export function toNewTaskValues({ filter, defaults, today }: NewTaskValuesInput): NewTaskValues {
  const conditions = toConditions(filter);
  const status = toOptionValue({
    conditions: toPropertyConditions(conditions, 'status'),
    fallback: defaults.status,
    options: newTaskStatusSchema.options,
    today,
  });
  const priority = toOptionValue({
    conditions: toPropertyConditions(conditions, 'priority'),
    fallback: defaults.priority,
    options: taskPrioritySchema.options,
    today,
  });
  const dueConditions = toPropertyConditions(conditions, 'due');
  const dueDate = toDueDate(dueConditions, defaults.due.date, today);
  const due = dueDate === defaults.due.date ? defaults.due : { date: dueDate, time: '' };
  return { status, priority, due };
}

function toOptionValue<Option extends string>({
  conditions,
  fallback,
  options,
  today,
}: NewTaskOptionInput<Option>): Option {
  const missed = conditions.find(condition => !isMatch(fallback, condition, today));
  if (missed === undefined) {
    return fallback;
  }

  const named = missed.operator === 'is' ? [missed.value] : [];
  const listed = missed.operator === 'isAnyOf' && Array.isArray(missed.value) ? missed.value : [];
  const value = [...named, ...listed].find(item => options.some(option => option === item));
  return options.find(option => option === value) ?? fallback;
}

function toDueDate(conditions: TaskViewCondition[], fallback: string, today: string): string {
  const fallbackValue = fallback === '' ? null : fallback;
  const missed = conditions.find(condition => !isMatch(fallbackValue, condition, today));
  if (missed === undefined) {
    return fallback;
  }

  const operand = resolveTaskViewOperand(missed.value, today);
  return missed.operator === 'is' && typeof operand === 'string' ? operand : today;
}

function isMatch(value: TaskViewValue, condition: TaskViewCondition, today: string): boolean {
  const operand = resolveTaskViewOperand(condition.value, today);
  return taskViewOperators[condition.operator](value, operand);
}

function toPropertyConditions(
  conditions: TaskViewCondition[],
  property: TaskViewProperty
): TaskViewCondition[] {
  return conditions.filter(condition => condition.property === property);
}

function toConditions(group: TaskViewGroup): TaskViewCondition[] {
  return group.conditions.flatMap(item => (item.type === 'group' ? toConditions(item) : [item]));
}
