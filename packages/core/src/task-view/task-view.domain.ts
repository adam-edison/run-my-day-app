import { z } from 'zod';

import type { DayAndTimeHistory } from '../day-and-time/day-and-time.domain';
import { createRequiredTextSchemas } from '../task/required-text.domain';
import type { Task } from '../task/task.domain';
import { taskViewProperties } from './task-view-properties.helpers';
import {
  dateOperators,
  emptyOperators,
  numberOperators,
  optionListOperators,
  relativeDateSchema,
  textOperators,
} from './task-view-property-types.helpers';

const nameSchemas = createRequiredTextSchemas('name');

export const taskViewPropertySchema = z.enum([
  'title',
  'status',
  'priority',
  'due',
  'repeat',
  'estimate',
  'steps',
  'createdAt',
  'id',
  'routine',
]);

export const taskViewOperatorSchema = z.enum([
  ...textOperators,
  ...optionListOperators,
  ...emptyOperators,
  ...dateOperators,
  ...numberOperators,
]);

const textSchema = z.string();

const textListSchema = z.array(textSchema);

const operandSchema = z.union([
  textSchema,
  z.number(),
  z.boolean(),
  textListSchema,
  relativeDateSchema,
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

export const sortablePropertySchema = taskViewPropertySchema.exclude(['id']);

export const taskViewSortSchema = z.strictObject({
  property: sortablePropertySchema,
  direction: z.enum(['ascending', 'descending']),
});

export const taskViewSortsSchema = z
  .array(taskViewSortSchema)
  .refine(hasEachPropertyOnce, 'Sort by each property once.');

export const emptyTaskViewFilter: TaskViewGroup = { type: 'group', match: 'all', conditions: [] };

export const taskViewNameSchema = nameSchemas.request;

export const createTaskViewRequestSchema = z.strictObject({ name: taskViewNameSchema });

export const taskViewIdRequestSchema = z.strictObject({ id: z.uuid() });

export const updateTaskViewRequestSchema = taskViewIdRequestSchema.extend({
  filter: taskViewFilterSchema,
  sorts: taskViewSortsSchema,
});

export const renameTaskViewRequestSchema = taskViewIdRequestSchema.extend({
  name: taskViewNameSchema,
});

export const taskViewSchema = z.strictObject({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  name: nameSchemas.stored,
  filter: taskViewFilterSchema,
  sorts: taskViewSortsSchema,
});

export const taskViewListSchema = z.array(taskViewSchema);

export type TaskViewProperty = z.infer<typeof taskViewPropertySchema>;

export type TaskViewOperator = z.infer<typeof taskViewOperatorSchema>;

export type TaskViewOperand = z.infer<typeof operandSchema>;

export interface TaskViewOperationInput {
  property: TaskViewProperty;
  operator: TaskViewOperator;
  value?: TaskViewOperand;
}

export type TaskViewCondition = z.infer<typeof taskViewConditionSchema>;

export type TaskViewGroupMatch = z.infer<typeof groupMatchSchema>;

export interface TaskViewGroup {
  type: 'group';
  match: TaskViewGroupMatch;
  conditions: (TaskViewCondition | TaskViewGroup)[];
}

export type TaskViewFilter = z.infer<typeof taskViewFilterSchema>;

export type TaskViewSort = z.infer<typeof taskViewSortSchema>;

export type CreateTaskViewRequest = z.infer<typeof createTaskViewRequestSchema>;

export type TaskViewIdRequest = z.infer<typeof taskViewIdRequestSchema>;

export type UpdateTaskViewRequest = z.infer<typeof updateTaskViewRequestSchema>;

export type RenameTaskViewRequest = z.infer<typeof renameTaskViewRequestSchema>;

export type TaskView = z.infer<typeof taskViewSchema>;

export type TaskViewQuery = Pick<TaskView, 'filter' | 'sorts'>;

export type TaskViewValue = string | number | boolean | null;

export type TaskViewResolvedOperand = string | number | boolean | string[] | undefined;

export interface TaskViewContext {
  history: DayAndTimeHistory;
  now: string;
  routineTaskIds: ReadonlySet<string>;
}

export interface TaskViewMoment {
  history: DayAndTimeHistory;
  now: string;
  today: string;
  routineTaskIds: ReadonlySet<string>;
}

export type TaskViewRead = (task: Task, moment: TaskViewMoment) => TaskViewValue;

export type TaskViewValueKind =
  'none' | 'text' | 'number' | 'date' | 'option' | 'options' | 'boolean' | 'ids';

export interface TaskViewOperatorChoice {
  operator: TaskViewOperator;
  valueKind: TaskViewValueKind;
}

export interface TaskViewPropertyDefinition {
  operationSchema: z.ZodType;
  operators: TaskViewOperatorChoice[];
  options: readonly string[];
  read: TaskViewRead;
  sortValue: TaskViewRead;
}

export interface TaskViewSortedTask<ViewTask extends Task = Task> {
  task: ViewTask;
  values: TaskViewValue[];
}

export interface TaskViewSortValuePair {
  first: TaskViewValue;
  second: TaskViewValue;
}

export interface TaskViewTextPair {
  text: string;
  part: string;
}

export type TaskViewOperatorTest = (
  value: TaskViewValue,
  operand: TaskViewResolvedOperand
) => boolean;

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
