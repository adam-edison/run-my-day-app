import { z } from 'zod';

import { changeIdShape } from '../change/change-id.domain';
import type { DayAndTimeHistory } from '../day-and-time/day-and-time.domain';
import type { Label } from '../label/label.domain';
import type { SkippedTask } from '../skipped-task/skipped-task.domain';
import { createRequiredTextSchemas } from '../task/required-text.domain';
import type { Task } from '../task/task.domain';
import { taskViewProperties } from './task-view-properties.helpers';
import {
  dateOperators,
  emptyOperators,
  numberOperators,
  numberRangeOperators,
  numberRangeSchema,
  optionListOperators,
  relativeDateSchema,
  textOperators,
} from '../list-query/list-field-types.helpers';
import type {
  ListCondition,
  ListFieldDefinition,
  ListGroup,
  ListOperator,
  ListOperand,
  ListSingleValue,
} from '../list-query/list-query.domain';

const nameSchemas = createRequiredTextSchemas('name');

export const taskViewPropertySchema = z.enum([
  'title',
  'status',
  'priority',
  'category',
  'tags',
  'due',
  'repeat',
  'estimate',
  'steps',
  'createdAt',
  'skippedAt',
  'id',
  'routine',
]);

export const taskViewOperatorSchema = z.enum([
  ...textOperators,
  ...optionListOperators,
  ...emptyOperators,
  ...dateOperators,
  ...numberOperators,
  ...numberRangeOperators,
]);

const textSchema = z.string();

const textListSchema = z.array(textSchema);

const operandSchema = z.union([
  textSchema,
  z.number(),
  z.boolean(),
  textListSchema,
  relativeDateSchema,
  numberRangeSchema,
]);

export const taskViewConditionSchema = z
  .strictObject({
    type: z.literal('condition'),
    property: taskViewPropertySchema,
    operator: taskViewOperatorSchema,
    value: operandSchema.optional(),
  })
  .refine(isOperationAllowed, 'Choose an operator and a value that fit this property.');

const groupMatchSchema = z.enum(['all', 'any']);

const thirdLevelGroupSchema = toGroupSchema(taskViewConditionSchema);

const secondLevelItemSchema = z.union([taskViewConditionSchema, thirdLevelGroupSchema]);

const secondLevelGroupSchema = toGroupSchema(secondLevelItemSchema);

const firstLevelItemSchema = z.union([taskViewConditionSchema, secondLevelGroupSchema]);

export const taskViewFilterSchema = toGroupSchema(firstLevelItemSchema);

export const sortablePropertySchema = taskViewPropertySchema.exclude(['id', 'category', 'tags']);

export const manualSortProperty = 'manual';

export const taskViewSortPropertySchema = z.enum([
  ...sortablePropertySchema.options,
  manualSortProperty,
]);

export const taskViewSortSchema = z.strictObject({
  property: taskViewSortPropertySchema,
  direction: z.enum(['ascending', 'descending']),
});

export const taskViewSortsSchema = z
  .array(taskViewSortSchema)
  .refine(hasEachPropertyOnce, 'Sort by each property once.')
  .refine(hasNothingBesideManual, 'Manual is the only sort of a view.');

export const manualSorts: TaskViewSort[] = [
  { property: manualSortProperty, direction: 'ascending' },
];

export const taskViewLimitUnitSchema = z.enum(['tasks', 'minutes']);

export const taskViewLimitSchema = z.strictObject({
  unit: taskViewLimitUnitSchema,
  count: z.int().min(1),
});

const taskIdSchema = z.uuid();

export const manualOrderSchema = z
  .array(taskIdSchema)
  .refine(hasEachTaskOnce, 'Give each task one place.');

export const emptyTaskViewFilter: TaskViewGroup = { type: 'group', match: 'all', conditions: [] };

export const taskViewNameSchema = nameSchemas.request;

export const createTaskViewRequestSchema = z.strictObject({
  name: taskViewNameSchema,
  filter: taskViewFilterSchema.default({ type: 'group', match: 'all', conditions: [] }),
  sorts: taskViewSortsSchema.default([]),
  manualOrder: manualOrderSchema.default([]),
  limit: taskViewLimitSchema.nullable().default(null),
  operationId: z.uuid().optional(),
});

export const taskViewIdRequestSchema = z.strictObject({ id: z.uuid() });

export const updateTaskViewRequestSchema = taskViewIdRequestSchema.extend({
  filter: taskViewFilterSchema,
  sorts: taskViewSortsSchema,
  limit: taskViewLimitSchema.nullable().optional(),
  ...changeIdShape,
});

export const renameTaskViewRequestSchema = taskViewIdRequestSchema.extend({
  name: taskViewNameSchema,
  ...changeIdShape,
});

export const deleteTaskViewRequestSchema = taskViewIdRequestSchema.extend(changeIdShape);

export const manualOrderRequestSchema = taskViewIdRequestSchema.extend({
  taskIds: manualOrderSchema,
  ...changeIdShape,
});

export const taskViewSchema = z.strictObject({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  name: nameSchemas.stored,
  filter: taskViewFilterSchema,
  sorts: taskViewSortsSchema,
  manualOrder: manualOrderSchema,
  limit: taskViewLimitSchema.nullable(),
});

export const taskViewListSchema = z.array(taskViewSchema);

export type TaskViewProperty = z.infer<typeof taskViewPropertySchema>;

export type TaskViewOperator = ListOperator;

export type TaskViewOperand = ListOperand;

export interface TaskViewOperationInput {
  property: TaskViewProperty;
  operator: TaskViewOperator;
  value?: TaskViewOperand;
}

export type TaskViewCondition = ListCondition<TaskViewProperty>;

export type TaskViewGroup = ListGroup<TaskViewProperty>;

export type TaskViewFilter = z.infer<typeof taskViewFilterSchema>;

export type SortableProperty = z.infer<typeof sortablePropertySchema>;

export type TaskViewSort = z.infer<typeof taskViewSortSchema>;

export type TaskViewLimitUnit = z.infer<typeof taskViewLimitUnitSchema>;

export type TaskViewLimit = z.infer<typeof taskViewLimitSchema>;

export type CreateTaskViewRequest = z.infer<typeof createTaskViewRequestSchema>;

export type TaskViewIdRequest = z.infer<typeof taskViewIdRequestSchema>;

export type UpdateTaskViewRequest = z.infer<typeof updateTaskViewRequestSchema>;

export type RenameTaskViewRequest = z.infer<typeof renameTaskViewRequestSchema>;

export type DeleteTaskViewRequest = z.infer<typeof deleteTaskViewRequestSchema>;

export type ManualOrderRequest = z.infer<typeof manualOrderRequestSchema>;

export type TaskView = z.infer<typeof taskViewSchema>;

export type TaskViewQuery = Pick<TaskView, 'filter' | 'sorts'> & Partial<Pick<TaskView, 'limit'>>;

export type OrderedTaskViewQuery = TaskViewQuery & Partial<Pick<TaskView, 'manualOrder'>>;

export type PlacedTask = Pick<Task, 'id' | 'createdAt'>;

export type OpenedOrder = Pick<TaskView, 'sorts' | 'manualOrder'>;

export interface TaskMove {
  shownTaskIds: string[];
  taskId: string;
  toIndex: number;
}

export type TaskViewValue = ListSingleValue;

export interface TaskViewContext {
  history: DayAndTimeHistory;
  now: string;
  routineTaskIds: ReadonlySet<string>;
  skippedTasks: ReadonlyMap<string, SkippedTask>;
  labels: Label[];
}

export interface TaskViewMoment extends Omit<TaskViewContext, 'labels'> {
  today: string;
}

export type TaskViewPropertyDefinition = ListFieldDefinition<Task, TaskViewMoment>;

function toGroupSchema<Item extends z.ZodType>(item: Item) {
  const conditions = z.array(item);
  return z.strictObject({ type: z.literal('group'), match: groupMatchSchema, conditions });
}

function isOperationAllowed({ property, operator, value }: TaskViewOperationInput): boolean {
  const { operationSchema } = taskViewProperties[property];
  const operation = value === undefined ? { operator } : { operator, value };
  return operationSchema.safeParse(operation).success;
}

function hasEachPropertyOnce(sorts: TaskViewSort[]): boolean {
  const properties = sorts.map(sort => sort.property);
  const uniqueProperties = new Set(properties);
  return uniqueProperties.size === sorts.length;
}

function hasNothingBesideManual(sorts: TaskViewSort[]): boolean {
  return sorts.length <= 1 || sorts.every(sort => sort.property !== manualSortProperty);
}

function hasEachTaskOnce(taskIds: string[]): boolean {
  const uniqueIds = new Set(taskIds);
  return uniqueIds.size === taskIds.length;
}
