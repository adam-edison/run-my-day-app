import { type NewTaskDraft, newTaskStatusSchema } from '../task/new-task.domain';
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
  NewTaskValueField,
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

function toOptionValue<Option extends string>({
  conditions,
  fallback,
  options,
  today,
}: NewTaskOptionInput<Option>): Option {
  const candidates = [fallback, ...conditions.flatMap(toNamedValues)];
  const value = candidates.find(
    item => options.some(option => option === item) && isEveryMatch(item, conditions, today)
  );
  return options.find(option => option === value) ?? fallback;
}

function toDueDate(conditions: TaskViewCondition[], fallback: string, today: string): string {
  const fallbackValue = fallback === '' ? null : fallback;
  if (isEveryMatch(fallbackValue, conditions, today)) {
    return fallback;
  }

  const named = conditions.flatMap(condition => {
    const operand = resolveTaskViewOperand(condition.value, today);
    return condition.operator === 'is' && typeof operand === 'string' ? [operand] : [];
  });
  const candidates = [...named, today];
  return candidates.find(date => isEveryMatch(date, conditions, today)) ?? candidates[0] ?? today;
}

function toNamedValues({ operator, value }: TaskViewCondition): string[] {
  if (operator === 'is' && typeof value === 'string') {
    return [value];
  }

  return operator === 'isAnyOf' && Array.isArray(value) ? value : [];
}

function isEveryMatch(value: TaskViewValue, conditions: TaskViewCondition[], today: string) {
  return conditions.every(condition => isMatch(value, condition, today));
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
