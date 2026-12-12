import type { Freq } from 'rrule-temporal';
import { z } from 'zod';

import { type DayOfTheWeek, daysOfTheWeek } from '../day-and-time/day-and-time.domain';
import { toDraftRepeat } from './repeat-draft.helpers';

const repeatIntervalSchema = z
  .int('Enter a whole number, such as 7.')
  .min(1, 'Enter a number from 1 to 999.')
  .max(999, 'Enter a number from 1 to 999.');

const dayOfTheWeekSchema = z.enum(daysOfTheWeek);

const repeatDaysSchema = z
  .array(dayOfTheWeekSchema)
  .refine(days => new Set(days).size === days.length, 'Choose each day once.');

export const monthlyPositionSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(-1),
]);

export const monthlyDaySchema = z.enum([...daysOfTheWeek, 'weekday', 'day']);

const monthlyOnSchema = z.strictObject({
  position: monthlyPositionSchema,
  day: monthlyDaySchema,
});

export const repeatRuleSchema = z.discriminatedUnion('frequency', [
  z.strictObject({ frequency: z.literal('daily'), interval: repeatIntervalSchema }),
  z.strictObject({
    frequency: z.literal('weekly'),
    interval: repeatIntervalSchema,
    days: repeatDaysSchema,
  }),
  z.strictObject({
    frequency: z.literal('monthly'),
    interval: repeatIntervalSchema,
    on: monthlyOnSchema.nullable(),
  }),
  z.strictObject({ frequency: z.literal('yearly'), interval: repeatIntervalSchema }),
]);

export const repeatBasisSchema = z.enum(['dueDate', 'completionDate']);

export const ifMissedSchema = z.enum(['stayOverdue', 'oweAll', 'moveOn']);

const repeatDateSchema = z.iso.date('Enter each date as year-month-day, such as 2026-03-03.');

const repeatDatesSchema = z
  .array(repeatDateSchema)
  .min(1, 'Enter at least one date.')
  .refine(
    dates => dates.every((date, index) => index === 0 || (dates[index - 1] ?? '') < date),
    'Enter each date once, from earliest to latest.'
  );

const repeatCountSchema = z
  .int('Enter a whole number, such as 10.')
  .min(1, 'Enter a number from 1 to 999.')
  .max(999, 'Enter a number from 1 to 999.');

export const repeatEndsSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('never') }),
  z.strictObject({
    type: z.literal('onDate'),
    date: z.iso.date('Enter the end date as year-month-day, such as 2026-12-31.'),
  }),
  z.strictObject({ type: z.literal('afterRepeats'), repeats: repeatCountSchema }),
]);

export const repeatEndsTypeSchema = z.enum(['never', 'onDate', 'afterRepeats']);

export const repeatSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('rule'),
    rule: repeatRuleSchema,
    basis: repeatBasisSchema,
    ifMissed: ifMissedSchema,
    ends: repeatEndsSchema,
  }),
  z.strictObject({ type: z.literal('dates'), dates: repeatDatesSchema, ifMissed: ifMissedSchema }),
]);

export const optionalRepeatSchema = repeatSchema.nullable();

export const repeatPresetSchema = z.enum([
  'none',
  'daily',
  'weekdays',
  'weekly',
  'monthly',
  'yearly',
  'custom',
  'dates',
]);

export const repeatFrequencySchema = z.enum(['daily', 'weekly', 'monthly', 'yearly']);

export const repeatDraftFieldsSchema = z.strictObject({
  preset: repeatPresetSchema,
  interval: z.string().trim(),
  frequency: repeatFrequencySchema,
  days: z.array(dayOfTheWeekSchema),
  monthlyOn: z.enum(['dueDay', 'position']),
  position: monthlyPositionSchema,
  positionDay: monthlyDaySchema,
  basis: repeatBasisSchema,
  dates: z.string(),
  ifMissed: ifMissedSchema,
  ends: repeatEndsTypeSchema,
  endDate: z.string().trim(),
  endRepeats: z.string().trim(),
});

export const repeatDraftSchema = repeatDraftFieldsSchema
  .transform(draft =>
    draft.preset === 'none' ? null : toDraftRepeat({ ...draft, preset: draft.preset })
  )
  .pipe(optionalRepeatSchema);

export type Repeat = z.infer<typeof repeatSchema>;

export type RepeatRule = z.infer<typeof repeatRuleSchema>;

export type RuleRepeat = Extract<Repeat, { type: 'rule' }>;

export type RepeatEnds = z.infer<typeof repeatEndsSchema>;

export type IfMissed = z.infer<typeof ifMissedSchema>;

export type RepeatDraft = z.infer<typeof repeatDraftFieldsSchema>;

export type RepeatPreset = z.infer<typeof repeatPresetSchema>;

export type RepeatFrequency = z.infer<typeof repeatFrequencySchema>;

export type MonthlyPosition = z.infer<typeof monthlyPositionSchema>;

export type MonthlyDay = z.infer<typeof monthlyDaySchema>;

export type MonthlyOn = z.infer<typeof monthlyOnSchema>;

export type RulePreset = Exclude<RepeatPreset, 'none' | 'custom' | 'dates'>;

export type ChosenRepeatDraft = RepeatDraft & { preset: Exclude<RepeatPreset, 'none'> };

export interface NextDueDateInput {
  repeat: Repeat;
  dueDate: string;
  today: string;
  firstDayOfWeek: DayOfTheWeek;
}

export type NextDueDate = { type: 'next'; date: string } | { type: 'ended' };

export interface RuleSearch {
  start: string;
  after: string;
  firstDayOfWeek: DayOfTheWeek;
}

export interface RuleParts {
  freq: Freq;
  interval: number;
  byDay?: string[];
  byMonthDay?: number[];
  bySetPos?: number[];
}
