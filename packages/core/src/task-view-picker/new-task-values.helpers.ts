import { Temporal } from 'temporal-polyfill';

import { type NewTaskDraft, newTaskStatusSchema } from '../task/new-task.domain';
import { taskPrioritySchema } from '../task/task-priority.domain';
import { taskViewOperators } from '../task-view/task-view-operators.helpers';
import { resolveTaskViewOperand } from '../task-view/task-view-tasks.helpers';
import type {
  TaskViewCondition,
  TaskViewGroup,
  TaskViewOperator,
  TaskViewProperty,
  TaskViewValue,
} from '../task-view/task-view.domain';
import type {
  NewTaskCandidateInput,
  NewTaskFieldInput,
  NewTaskValueField,
  NewTaskValues,
  NewTaskValuesInput,
} from './task-view-picker.domain';

const candidatesByOperator: Record<
  TaskViewOperator,
  (input: NewTaskCandidateInput) => TaskViewValue[]
> = {
  is: ({ operand }) => (typeof operand === 'string' ? [operand] : []),
  isNot: ({ operand, options }) => (options ?? []).filter(option => option !== operand),
  isAnyOf: ({ operand }) => (Array.isArray(operand) ? operand : []),
  isNoneOf: ({ operand, options }) =>
    (options ?? []).filter(option => !Array.isArray(operand) || !operand.includes(option)),
  isEmpty: () => [null],
  isNotEmpty: ({ options, today }) => (options === null ? [today] : [...options]),
  isBefore: ({ operand, today }) => [today, ...toShiftedDate(operand, -1)],
  isOnOrBefore: ({ operand, today }) => [today, ...toShiftedDate(operand, 0)],
  isAfter: ({ operand, today }) => [today, ...toShiftedDate(operand, 1)],
  isOnOrAfter: ({ operand, today }) => [today, ...toShiftedDate(operand, 0)],
  contains: () => [],
  doesNotContain: () => [],
  startsWith: () => [],
  endsWith: () => [],
  greaterThan: () => [],
  lessThan: () => [],
  greaterThanOrEqualTo: () => [],
  lessThanOrEqualTo: () => [],
};

export function toNewTaskValues({ filter, defaults, today }: NewTaskValuesInput): NewTaskValues {
  const conditions = toConditions(filter);
  const statusValue = toFieldValue({
    conditions: toPropertyConditions(conditions, 'status'),
    fallback: defaults.status,
    options: newTaskStatusSchema.options,
    today,
  });
  const priorityValue = toFieldValue({
    conditions: toPropertyConditions(conditions, 'priority'),
    fallback: defaults.priority,
    options: taskPrioritySchema.options,
    today,
  });
  const dueDate = defaults.due.date === '' ? null : defaults.due.date;
  const dueValue = toFieldValue({
    conditions: toPropertyConditions(conditions, 'due'),
    fallback: dueDate,
    options: null,
    today,
  });
  const status = newTaskStatusSchema.options.find(option => option === statusValue);
  const priority = taskPrioritySchema.options.find(option => option === priorityValue);
  const isDueKept = dueValue === dueDate || typeof dueValue !== 'string';
  return {
    status: status ?? defaults.status,
    priority: priority ?? defaults.priority,
    due: isDueKept ? defaults.due : { date: dueValue, time: '' },
  };
}

export function withNewTaskValues(
  draft: NewTaskDraft,
  chosenFields: NewTaskValueField[],
  values: NewTaskValues | null
): NewTaskDraft {
  if (values === null) {
    return draft;
  }

  return {
    ...draft,
    status: chosenFields.includes('status') ? draft.status : values.status,
    priority: chosenFields.includes('priority') ? draft.priority : values.priority,
    due: chosenFields.includes('due') ? draft.due : values.due,
  };
}

function toFieldValue({ conditions, fallback, options, today }: NewTaskFieldInput): TaskViewValue {
  const candidates = conditions.flatMap(({ operator, value }) => {
    const operand = resolveTaskViewOperand(value, today);
    return candidatesByOperator[operator]({ operand, options, today });
  });
  const allowed = [fallback, ...candidates].filter(value => isAllowed(value, options));
  const value = allowed.find(item => isEveryMatch(item, conditions, today));
  return value === undefined ? fallback : value;
}

function isAllowed(value: TaskViewValue, options: readonly string[] | null): boolean {
  if (options === null) {
    return value === null || typeof value === 'string';
  }

  return typeof value === 'string' && options.includes(value);
}

function toShiftedDate(operand: unknown, days: number): string[] {
  if (typeof operand !== 'string') {
    return [];
  }

  const date = Temporal.PlainDate.from(operand).add({ days });
  return [date.toString()];
}

function isEveryMatch(value: TaskViewValue, conditions: TaskViewCondition[], today: string) {
  return conditions.every(({ operator, value: operandValue }) => {
    const operand = resolveTaskViewOperand(operandValue, today);
    return taskViewOperators[operator](value, operand);
  });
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
