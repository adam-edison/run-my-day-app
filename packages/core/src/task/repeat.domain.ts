import type { Freq } from 'rrule-temporal';
import { z } from 'zod';

import { type DayOfTheWeek, daysOfTheWeek } from '../day-and-time/day-and-time.domain';
import { hasOccurrence } from './repeat-occurrence.helpers';

const repeatIntervalSchema = z
  .int('Enter a whole number, such as 7.')
  .min(1, 'Enter a number from 1 to 999.')
  .max(999, 'Enter a number from 1 to 999.');

const dayOfTheWeekSchema = z.enum(daysOfTheWeek);

const repeatDaysSchema = z
  .array(dayOfTheWeekSchema)
  .min(1, 'Choose at least one day.')
  .refine(days => new Set(days).size === days.length, 'Choose each day once.')
  .transform(days => daysOfTheWeek.filter(day => days.includes(day)));

export const monthlyPositionSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(-1),
]);

export const monthlyDaySchema = z.enum([...daysOfTheWeek, 'weekday']);

export const dayOfTheMonthSchema = z.int().min(1).max(31);

export const monthSchema = z.int().min(1).max(12);

const monthlyOnSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('day'), day: dayOfTheMonthSchema }),
  z.strictObject({ type: z.literal('lastDay') }),
  z.strictObject({
    type: z.literal('position'),
    position: monthlyPositionSchema,
    day: monthlyDaySchema,
  }),
]);

const daysInMonth = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const yearlyRuleSchema = z
  .strictObject({
    frequency: z.literal('yearly'),
    interval: repeatIntervalSchema,
    month: monthSchema,
    day: dayOfTheMonthSchema,
  })
  .refine(({ month, day }) => day <= (daysInMonth[month - 1] ?? 0), {
    error: 'Choose a day that this month has.',
    path: ['day'],
  });

export const completionUnitSchema = z.enum(['days', 'weeks', 'months', 'years']);

export const repeatRuleSchema = z.discriminatedUnion('frequency', [
  z.strictObject({
    frequency: z.literal('weekly'),
    interval: repeatIntervalSchema,
    days: repeatDaysSchema,
  }),
  z.strictObject({
    frequency: z.literal('monthly'),
    interval: repeatIntervalSchema,
    on: monthlyOnSchema,
  }),
  yearlyRuleSchema,
  z.strictObject({
    frequency: z.literal('afterCompletion'),
    interval: repeatIntervalSchema,
    unit: completionUnitSchema,
  }),
]);

export const repeatStartDateSchema = z.iso.date();

export const repeatSchema = z
  .strictObject({ rule: repeatRuleSchema, startDate: repeatStartDateSchema })
  .refine(hasOccurrence, {
    error: 'This repeat never lands on a date. Choose another day or interval.',
    path: ['rule'],
  });

export const optionalRepeatSchema = repeatSchema.nullable();

export const repeatPresetSchema = z.enum([
  'none',
  'daily',
  'weekdays',
  'weekly',
  'monthly',
  'yearly',
  'custom',
]);

export const rulePresetSchema = repeatPresetSchema.exclude(['none', 'custom']);

export const customUnitSchema = z.enum([
  'weeks',
  'months',
  'years',
  'daysAfterCompletion',
  'weeksAfterCompletion',
  'monthsAfterCompletion',
  'yearsAfterCompletion',
]);

export const monthlyOnChoiceSchema = z.enum(['day', 'lastDay', 'position']);

export const repeatDraftSchema = z.strictObject({
  preset: repeatPresetSchema,
  interval: z.string().trim(),
  unit: customUnitSchema,
  days: z.array(dayOfTheWeekSchema),
  monthlyOn: monthlyOnChoiceSchema,
  dayOfMonth: dayOfTheMonthSchema,
  month: monthSchema,
  position: monthlyPositionSchema,
  positionDay: monthlyDaySchema,
  startDate: z.string(),
});

export type Repeat = z.infer<typeof repeatSchema>;

export type RepeatRule = z.infer<typeof repeatRuleSchema>;

export type CalendarRule = Exclude<RepeatRule, { frequency: 'afterCompletion' }>;

export type RepeatDraft = z.infer<typeof repeatDraftSchema>;

export type RepeatPreset = z.infer<typeof repeatPresetSchema>;

export type CustomUnit = z.infer<typeof customUnitSchema>;

export type CompletionUnit = z.infer<typeof completionUnitSchema>;

export type MonthlyPosition = z.infer<typeof monthlyPositionSchema>;

export type MonthlyDay = z.infer<typeof monthlyDaySchema>;

export type MonthlyOn = z.infer<typeof monthlyOnSchema>;

export type RulePreset = z.infer<typeof rulePresetSchema>;

export interface NextDueDateInput {
  repeat: Repeat;
  dueDate: string;
  today: string;
  firstDayOfWeek: DayOfTheWeek;
}

export interface RuleParts {
  freq: Freq;
  interval: number;
  byDay?: string[];
  byMonthDay?: number[];
  byMonth?: number[];
  bySetPos?: number[];
}
