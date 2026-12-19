import { Temporal } from 'temporal-polyfill';

import { type NewTaskDraft, newTaskStatusSchema } from '../task/new-task.domain';
import { toPresetRepeat } from '../task/repeat-preset.helpers';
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
  NewTaskRepeatInput,
  NewTaskValueField,
  NewTaskValues,
  NewTaskValuesInput,
} from './new-task-values.domain';

const candidatesByOperator: Record<
  TaskViewOperator,
  (input: NewTaskCandidateInput) => TaskViewValue[]
> = {
  is: ({ operand }) =>
    typeof operand === 'string' || typeof operand === 'boolean' ? [operand] : [],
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
  const dueConditions = toPropertyConditions(conditions, 'due');
  const dueValue = toFieldValue({
    conditions: dueConditions,
    fallback: dueDate,
    options: null,
    today,
  });
  const isRepeated = toFieldValue({
    conditions: toPropertyConditions(conditions, 'repeat'),
    fallback: defaults.repeat !== null,
    options: null,
    today,
  });
  const status = newTaskStatusSchema.options.find(option => option === statusValue);
  const priority = taskPrioritySchema.options.find(option => option === priorityValue);
  const isDueKept = dueValue === dueDate || typeof dueValue !== 'string';
  const due = isDueKept ? defaults.due : { date: dueValue, time: '', isOptional: false };
  const isRepeatKept = isRepeated === (defaults.repeat !== null);
  const repeatValues = isRepeatKept
    ? { due, repeat: defaults.repeat }
    : toRepeatValues({ isRepeated, due, dueConditions, today });
  return {
    status: status ?? defaults.status,
    priority: priority ?? defaults.priority,
    ...repeatValues,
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
    repeat: chosenFields.includes('due') ? draft.repeat : values.repeat,
  };
}

function toRepeatValues({ isRepeated, due, dueConditions, today }: NewTaskRepeatInput) {
  if (isRepeated !== true) {
    return { due, repeat: null };
  }

  const isTodayAllowed = isEveryMatch(today, dueConditions, today);
  const dueDate = due.date === '' && isTodayAllowed ? today : due.date;
  const { repeat } = toPresetRepeat({ preset: 'daily', dueDate, repeat: null });
  return { due: { ...due, date: dueDate }, repeat };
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
    return typeof value !== 'number';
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
