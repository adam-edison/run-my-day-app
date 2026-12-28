import { z } from 'zod';

import { hasRangeEnd } from './number-range.helpers';
import type {
  ListFieldDefinition,
  ListOperatorChoice,
  ListRead,
  ListValueKind,
} from './list-query.domain';

export const textOperators = [
  'contains',
  'doesNotContain',
  'is',
  'isNot',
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

export const numberRangeOperators = ['isBetween'] as const;

const emptyOperation = z.strictObject({ operator: z.enum(emptyOperators) });

const numberOperation = z.strictObject({ operator: z.enum(numberOperators), value: z.number() });

const emptyChoices = toChoices(emptyOperators, 'none');

export const relativeDateSchema = z.strictObject({
  daysFromToday: z.int().min(-36_600).max(36_600),
});

const rangeEndSchema = z.number().optional();

export const numberRangeSchema = z
  .strictObject({ lowest: rangeEndSchema, highest: rangeEndSchema })
  .refine(hasRangeEnd);

const dateOperandSchema = z.union([z.iso.date(), relativeDateSchema]);

export function textField<Item, Moment>(
  read: ListRead<Item, Moment>
): ListFieldDefinition<Item, Moment> {
  const operationSchema = z.discriminatedUnion('operator', [
    z.strictObject({ operator: z.enum(textOperators), value: z.string() }),
    emptyOperation,
  ]);
  const operators = [...toChoices(textOperators, 'text'), ...emptyChoices];
  return { operationSchema, operators, options: [], read, sortValue: read };
}

export function optionField<Item, Moment, Option extends string>(
  option: z.ZodEnum<Record<Option, Option>>,
  read: ListRead<Item, Moment, Option>
): ListFieldDefinition<Item, Moment> {
  const optionList = z.array(option).min(1);
  const operationSchema = z.discriminatedUnion('operator', [
    z.strictObject({ operator: z.enum(optionOperators), value: option }),
    z.strictObject({ operator: z.enum(optionListOperators), value: optionList }),
    emptyOperation,
  ]);
  const operators = [
    ...toChoices(optionOperators, 'option'),
    ...toChoices(optionListOperators, 'options'),
    ...emptyChoices,
  ];
  return {
    operationSchema,
    operators,
    options: option.options,
    read,
    sortValue: (item, moment) => {
      const value = read(item, moment);
      return option.options.indexOf(value);
    },
  };
}

export function optionListField<Item, Moment, Option extends string>(
  option: z.ZodEnum<Record<Option, Option>>,
  read: ListRead<Item, Moment, Option[]>
): ListFieldDefinition<Item, Moment> {
  const optionList = z.array(option).min(1);
  const operator = z.enum(optionListOperators);
  const operationSchema = z.strictObject({ operator, value: optionList });
  const operators = toChoices(optionListOperators, 'options');
  const { options } = option;
  return { operationSchema, operators, options, read, sortValue: () => null };
}

export function dateField<Item, Moment>(
  read: ListRead<Item, Moment>,
  sortValue: ListRead<Item, Moment>
): ListFieldDefinition<Item, Moment> {
  const operationSchema = z.discriminatedUnion('operator', [
    z.strictObject({ operator: z.enum(dateOperators), value: dateOperandSchema }),
    emptyOperation,
  ]);
  const operators = [...toChoices(dateOperators, 'date'), ...emptyChoices];
  return { operationSchema, operators, options: [], read, sortValue };
}

export function numberField<Item, Moment>(
  read: ListRead<Item, Moment>
): ListFieldDefinition<Item, Moment> {
  const operationSchema = z.discriminatedUnion('operator', [numberOperation, emptyOperation]);
  const operators = [...toChoices(numberOperators, 'number'), ...emptyChoices];
  return { operationSchema, operators, options: [], read, sortValue: read };
}

export function numberRangeField<Item, Moment>(
  read: ListRead<Item, Moment>
): ListFieldDefinition<Item, Moment> {
  const operationSchema = z.discriminatedUnion('operator', [
    numberOperation,
    z.strictObject({ operator: z.enum(numberRangeOperators), value: numberRangeSchema }),
    emptyOperation,
  ]);
  const operators = [
    ...toChoices(numberOperators, 'number'),
    ...toChoices(numberRangeOperators, 'numberRange'),
    ...emptyChoices,
  ];
  return { operationSchema, operators, options: [], read, sortValue: read };
}

export function checkboxField<Item, Moment>(
  read: ListRead<Item, Moment>
): ListFieldDefinition<Item, Moment> {
  const operationSchema = z.strictObject({ operator: z.literal('is'), value: z.boolean() });
  const operators = toChoices(['is'], 'boolean');
  return { operationSchema, operators, options: [], read, sortValue: read };
}

export function idField<Item, Moment>(
  read: ListRead<Item, Moment>
): ListFieldDefinition<Item, Moment> {
  const id = z.uuid();
  const ids = z.array(id).min(1);
  const operationSchema = z.strictObject({ operator: z.enum(optionListOperators), value: ids });
  const operators = toChoices(optionListOperators, 'ids');
  return { operationSchema, operators, options: [], read, sortValue: read };
}

export function valuesField<Item, Moment>(
  readValues: (item: Item) => string[]
): ListFieldDefinition<Item, Moment> {
  const value = z.string();
  const values = z.array(value).min(1);
  const operationSchema = z.discriminatedUnion('operator', [
    z.strictObject({ operator: z.enum(optionListOperators), value: values }),
    emptyOperation,
  ]);
  const operators = [...toChoices(optionListOperators, 'values'), ...emptyChoices];
  return {
    operationSchema,
    operators,
    options: [],
    read: readValues,
    sortValue: item => {
      const itemValues = readValues(item);
      return itemValues.length === 0 ? null : itemValues.join(', ');
    },
  };
}

function toChoices(
  operators: readonly ListOperatorChoice['operator'][],
  valueKind: ListValueKind
): ListOperatorChoice[] {
  return operators.map(operator => ({ operator, valueKind }));
}
