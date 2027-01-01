import { toUserDate } from '@run-my-day/core/day-and-time';
import { withNestedTags } from '@run-my-day/core/label';
import {
  type ListOperator,
  type ListResolvedOperand,
  resolveListOperand,
  toNumberRange,
} from '@run-my-day/core/list-query';
import type { SkippedTask } from '@run-my-day/core/skipped-task';
import {
  isManualSort,
  manualSortProperty,
  type OrderedTaskViewQuery,
  toHiddenStatuses,
  type TaskViewCondition,
  type TaskViewGroup,
  type TaskViewProperty,
  type TaskViewSort,
} from '@run-my-day/core/task-view';
import { and, asc, desc, notInArray, or, type SQL, sql, type SQLWrapper } from 'drizzle-orm';

import type { ConditionTest, SqlOperand } from './device-data.domain';
import { deviceTask, deviceTaskValues } from './device-data.schema';
import type { TaskQueryMoment } from './device-task-list.domain';

const everyTask = sql`1`;

const manualPlace = sql`manual_place.key`;

const operatorTests: Record<ListOperator, ConditionTest> = {
  is: (value, operand) => sql`${value} is ${operand}`,
  isNot: (value, operand) => sql`${value} is not ${operand}`,
  contains: (value, operand) => sql`instr(${value}, ${operand}) > 0`,
  doesNotContain: (value, operand) => sql`instr(${value}, ${operand}) = 0`,
  startsWith: (value, operand) => sql`instr(${value}, ${operand}) = 1`,
  endsWith: (value, operand) =>
    sql`(${operand} = '' or substr(${value}, -length(${operand})) = ${operand})`,
  isAnyOf: toListTest,
  isNoneOf: (value, operand) => sql`${toListTest(value, operand)} is not 1`,
  isEmpty: value => sql`${value} is null`,
  isNotEmpty: value => sql`${value} is not null`,
  isBefore: (value, operand) => sql`${value} < ${operand}`,
  isAfter: (value, operand) => sql`${value} > ${operand}`,
  isOnOrBefore: (value, operand) => sql`${value} <= ${operand}`,
  isOnOrAfter: (value, operand) => sql`${value} >= ${operand}`,
  greaterThan: (value, operand) => sql`${value} > ${operand}`,
  lessThan: (value, operand) => sql`${value} < ${operand}`,
  greaterThanOrEqualTo: (value, operand) => sql`${value} >= ${operand}`,
  lessThanOrEqualTo: (value, operand) => sql`${value} <= ${operand}`,
  isBetween: toRangeTest,
};

const labelProperties: TaskViewProperty[] = ['category', 'tags'];

const labelTests: Partial<Record<ListOperator, ConditionTest>> = {
  isAnyOf: toLabelTest,
  isNoneOf: (value, operand) => sql`not ${toLabelTest(value, operand)}`,
};

export function toViewCondition(filter: TaskViewGroup, moment: TaskQueryMoment): SQL {
  const hiddenStatuses = toHiddenStatuses(filter);
  const isShown =
    hiddenStatuses.length === 0 ? everyTask : notInArray(deviceTaskValues.status, hiddenStatuses);
  const nestedFilter = withNestedTags(filter, moment.labels);
  const isMatch = toGroupCondition(nestedFilter, moment);
  return sql`(${isShown} and ${isMatch})`;
}

const isOpen = notInArray(deviceTaskValues.status, ['done', 'canceled', 'archived']);

const hasExtraCompletions = sql`exists (
  select 1 from ${deviceTask}
  where ${deviceTask.id} = ${deviceTaskValues.id}
    and json_extract(${deviceTask.task}, '$.extraCompletions') = 1
)`;

export const isUnarchived = notInArray(deviceTaskValues.status, ['archived']);

export function toAllTasksCondition(areDoneAndCanceledShown: boolean): SQL {
  return areDoneAndCanceledShown
    ? everyTask
    : notInArray(deviceTaskValues.status, ['done', 'canceled']);
}

export function toSearchCondition(search: string): SQL {
  const text = search.trim().toLocaleLowerCase();
  return sql`instr(${deviceTaskValues.searchText}, ${text}) > 0`;
}

export function toTaskOrder(view: OrderedTaskViewQuery | null, moment: TaskQueryMoment): SQL[] {
  const byPosition = asc(deviceTask.position);

  if (view === null) {
    return [byPosition];
  }

  const byCreation = asc(deviceTaskValues.createdAtOrder);
  const orders = isManualSort(view.sorts)
    ? [sql`${manualPlace} is null`, manualPlace]
    : view.sorts.flatMap(sort => toFieldOrder(sort, moment));
  return [...orders, byCreation, byPosition];
}

export function toManualPlaces(view: OrderedTaskViewQuery | null): SQL {
  const isManual = view !== null && isManualSort(view.sorts);
  const places = JSON.stringify(isManual ? view.manualOrder : []);
  return sql`(
    select min(key) as key, value from json_each(${places}) group by value
  ) as manual_place`;
}

export function isInManualPlace(): SQL {
  return sql`manual_place.value = ${deviceTaskValues.id}`;
}

export function toIdListCondition(ids: string[]): SQL {
  return toListTest(deviceTaskValues.id, ids);
}

export function toPlayedOnCondition(today: string): SQL {
  const isLater = isDueAfter(today);
  return sql`(${isOpen} and (${isLater} is not 1 or ${hasExtraCompletions}))`;
}

export function toNotDueCondition(today: string): SQL {
  const isLater = isDueAfter(today);
  return sql`(${isOpen} and ${isLater} is 1 and not ${hasExtraCompletions})`;
}

export function toLongTaskCondition(limitSeconds: number): SQL {
  return sql`(${isOpen} and ${deviceTaskValues.estimate} > ${limitSeconds})`;
}

function isDueAfter(today: string): SQL {
  return sql`(substr(${deviceTaskValues.dueOrder}, 1, 10) > ${today})`;
}

function toGroupCondition({ match, conditions }: TaskViewGroup, moment: TaskQueryMoment): SQL {
  const tests = conditions.map(item =>
    item.type === 'group' ? toGroupCondition(item, moment) : toConditionTest(item, moment)
  );
  const isMatch = match === 'all' ? and(...tests) : or(...tests);
  return isMatch === undefined ? everyTask : sql`(${isMatch})`;
}

function toConditionTest(
  { property, operator, value }: TaskViewCondition,
  moment: TaskQueryMoment
): SQL {
  const operand = resolveListOperand(value, moment.today);
  const filterValue = toFilterValue(property, moment);
  const sqlOperand = toSqlOperand(operand);
  const labelTest = labelProperties.includes(property) ? labelTests[operator] : undefined;
  const toTest = labelTest ?? operatorTests[operator];
  return toTest(filterValue, sqlOperand);
}

function toSqlOperand(operand: ListResolvedOperand): SqlOperand {
  if (typeof operand === 'boolean') {
    return Number(operand);
  }

  return typeof operand === 'string' ? operand.toLocaleLowerCase() : (operand ?? '');
}

function toRangeTest(value: SQLWrapper, operand: SqlOperand): SQL {
  const { lowest, highest } = toNumberRange(operand);
  const isAboveLowest = lowest === undefined ? sql`1` : sql`${value} >= ${lowest}`;
  const isBelowHighest = highest === undefined ? sql`1` : sql`${value} <= ${highest}`;
  return sql`(${value} is not null and ${isAboveLowest} and ${isBelowHighest})`;
}

function toListTest(value: SQLWrapper, operand: SqlOperand): SQL {
  const list = JSON.stringify(operand);
  return sql`(${value} in (select value from json_each(${list})))`;
}

function toLabelTest(value: SQLWrapper, operand: SqlOperand): SQL {
  const list = JSON.stringify(operand === '' ? [] : operand);
  return sql`exists (
    select 1 from json_each(${value}) as task_label
    where task_label.value in (select value from json_each(${list}))
  )`;
}

function toFilterValue(property: TaskViewProperty, moment: TaskQueryMoment) {
  if (property === 'skippedAt') {
    return toSkippedValue(moment, ({ skippedAt }) => toUserDate(moment.history, skippedAt));
  }

  return property === 'routine' ? toRoutineCondition(moment) : deviceTaskValues[property];
}

function toSkippedValue(
  { skippedTasks }: TaskQueryMoment,
  toValue: (task: SkippedTask) => string
): SQL {
  const pairs = skippedTasks.map(task => [task.taskId, toValue(task)] as const);
  const values = Object.fromEntries(pairs);
  const valuesByTask = JSON.stringify(values);
  return sql`(select value from json_each(${valuesByTask}) where key = ${deviceTaskValues.id})`;
}

function toRoutineCondition({ readRoutineTaskIds }: TaskQueryMoment): SQL {
  const routineTaskIds = readRoutineTaskIds();
  return toIdListCondition(routineTaskIds);
}

function toFieldOrder({ property, direction }: TaskViewSort, moment: TaskQueryMoment): SQL[] {
  if (property === manualSortProperty) {
    return [];
  }

  const value = toSortValue(property, moment);
  return [sql`${value} is null`, direction === 'ascending' ? asc(value) : desc(value)];
}

function toSortValue(
  property: Exclude<TaskViewSort['property'], typeof manualSortProperty>,
  moment: TaskQueryMoment
) {
  if (property === 'skippedAt') {
    return toSkippedValue(moment, ({ skippedAt }) => skippedAt);
  }

  return property === 'routine' ? toRoutineCondition(moment) : deviceTaskValues[`${property}Order`];
}
