import { z } from 'zod';

import type { TaskViewPropertyDefinition, TaskViewRead } from './task-view.domain';

export const textOperators = [
  'is',
  'isNot',
  'contains',
  'doesNotContain',
  'startsWith',
  'endsWith',
] as const;

const optionOperators = ['is', 'isNot'] as const;

export const optionListOperators = ['isAnyOf', 'isNoneOf'] as const;

export const emptyOperators = ['isEmpty', 'isNotEmpty'] as const;

export const dateOperators = ['is', 'isBefore', 'isAfter', 'isOnOrBefore', 'isOnOrAfter'] as const;

export const numberOperators = [
  'is',
  'isNot',
  'greaterThan',
  'lessThan',
  'greaterThanOrEqualTo',
  'lessThanOrEqualTo',
] as const;

const emptyOperation = z.strictObject({ operator: z.enum(emptyOperators) });

export const relativeDateSchema = z.strictObject({
  daysFromToday: z.int().min(-36_600).max(36_600),
});

const dateOperandSchema = z.union([z.iso.date(), relativeDateSchema]);

export function textProperty(read: TaskViewRead): TaskViewPropertyDefinition {
  const operationSchema = z.discriminatedUnion('operator', [
    z.strictObject({ operator: z.enum(textOperators), value: z.string() }),
    emptyOperation,
  ]);
  return { operationSchema, read, sortValue: read };
}

export function optionProperty<Option extends string>(
  option: z.ZodEnum<Record<Option, Option>>,
  read: (...input: Parameters<TaskViewRead>) => Option
): TaskViewPropertyDefinition {
  const optionList = z.array(option).min(1);
  const operationSchema = z.discriminatedUnion('operator', [
    z.strictObject({ operator: z.enum(optionOperators), value: option }),
    z.strictObject({ operator: z.enum(optionListOperators), value: optionList }),
    emptyOperation,
  ]);
  return {
    operationSchema,
    read,
    sortValue: (task, moment) => {
      const value = read(task, moment);
      return option.options.indexOf(value);
    },
  };
}

export function dateProperty(
  read: TaskViewRead,
  sortValue: TaskViewRead
): TaskViewPropertyDefinition {
  const operationSchema = z.discriminatedUnion('operator', [
    z.strictObject({ operator: z.enum(dateOperators), value: dateOperandSchema }),
    emptyOperation,
  ]);
  return { operationSchema, read, sortValue };
}

export function numberProperty(read: TaskViewRead): TaskViewPropertyDefinition {
  const operationSchema = z.discriminatedUnion('operator', [
    z.strictObject({ operator: z.enum(numberOperators), value: z.number() }),
    emptyOperation,
  ]);
  return { operationSchema, read, sortValue: read };
}

export function checkboxProperty(read: TaskViewRead): TaskViewPropertyDefinition {
  const operationSchema = z.strictObject({ operator: z.literal('is'), value: z.boolean() });
  return { operationSchema, read, sortValue: read };
}

export function idProperty(read: TaskViewRead): TaskViewPropertyDefinition {
  const id = z.uuid();
  const ids = z.array(id).min(1);
  const operationSchema = z.strictObject({ operator: z.enum(optionListOperators), value: ids });
  return { operationSchema, read, sortValue: read };
}
