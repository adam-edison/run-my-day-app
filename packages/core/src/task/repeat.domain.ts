import type { Freq } from 'rrule-temporal';
import { z } from 'zod';

import { type DayOfTheWeek, daysOfTheWeek } from '../day-and-time/day-and-time.domain';

const wholeNumberSchema = z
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

const dayOfTheMonthSchema = z.int().min(1).max(31);

const monthlyOnSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('day'), day: dayOfTheMonthSchema }),
  z.strictObject({ type: z.literal('lastDay') }),
  z.strictObject({
    type: z.literal('position'),
    position: monthlyPositionSchema,
    day: dayOfTheWeekSchema,
  }),
]);

const daysInMonth = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const yearlyRuleSchema = z
  .strictObject({
    frequency: z.literal('yearly'),
    interval: wholeNumberSchema,
    month: z.int().min(1).max(12),
    day: dayOfTheMonthSchema,
  })
  .refine(({ month, day }) => day <= (daysInMonth[month - 1] ?? 0), {
    error: 'Choose a day that this month has.',
    path: ['day'],
  });

const dailyRuleSchema = z
  .strictObject({
    frequency: z.literal('daily'),
    interval: wholeNumberSchema,
    skipWeekends: z.boolean(),
  })
  .refine(({ interval, skipWeekends }) => !skipWeekends || interval % 7 !== 0, {
    error: 'A multiple of 7 days keeps one weekday. Turn off Skip weekends.',
    path: ['skipWeekends'],
  });

export const calendarRuleSchema = z.discriminatedUnion('frequency', [
  dailyRuleSchema,
  z.strictObject({
    frequency: z.literal('weekly'),
    interval: wholeNumberSchema,
    days: repeatDaysSchema,
  }),
  z.strictObject({
    frequency: z.literal('monthly'),
    interval: wholeNumberSchema,
    on: monthlyOnSchema,
  }),
  yearlyRuleSchema,
]);

export const completionUnitSchema = z.enum(['days', 'weeks', 'months', 'years']);

const repeatEndsSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('never') }),
  z.strictObject({ type: z.literal('onDate'), date: z.iso.date('Enter the end date.') }),
  z.strictObject({ type: z.literal('afterCount'), count: wholeNumberSchema }),
]);

const repeatDateSchema = z.iso.date();

const repeatDatesSchema = z
  .array(repeatDateSchema)
  .min(1, 'Choose at least one date.')
  .transform(toSortedDates);

export const repeatSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('dueDates'), rule: calendarRuleSchema, ends: repeatEndsSchema }),
  z.strictObject({
    type: z.literal('completionDate'),
    interval: wholeNumberSchema,
    unit: completionUnitSchema,
    ends: repeatEndsSchema,
  }),
  z.strictObject({ type: z.literal('specificDates'), dates: repeatDatesSchema }),
]);

export const optionalRepeatSchema = repeatSchema.nullable();

export const repeatPresetSchema = z.enum([
  'none',
  'daily',
  'weekly',
  'weekdays',
  'monthly',
  'yearly',
  'custom',
]);

const nonRulePresets = ['none', 'custom'] as const;

export const rulePresetSchema = repeatPresetSchema.exclude(nonRulePresets);

export const repeatTypeSchema = z.enum(['dueDates', 'completionDate', 'specificDates']);

export const monthlyOnChoiceSchema = z.enum(['day', 'position', 'lastPosition', 'lastDay']);

export const repeatEndsChoiceSchema = z.enum(['never', 'onDate', 'afterCount']);

export const repeatDraftSchema = z.strictObject({
  preset: repeatPresetSchema,
  type: repeatTypeSchema,
  interval: z.string().trim(),
  unit: completionUnitSchema,
  days: z.array(dayOfTheWeekSchema),
  monthlyOn: monthlyOnChoiceSchema,
  skipWeekends: z.boolean(),
  dates: z.string().array(),
  ends: repeatEndsChoiceSchema,
  endDate: z.string().trim(),
  endCount: z.string().trim(),
});

export type Repeat = z.infer<typeof repeatSchema>;

export type CalendarRule = z.infer<typeof calendarRuleSchema>;

export type RepeatEnds = z.infer<typeof repeatEndsSchema>;

export type RepeatDraft = z.infer<typeof repeatDraftSchema>;

export type RepeatPreset = z.infer<typeof repeatPresetSchema>;

export type RepeatType = z.infer<typeof repeatTypeSchema>;

export type CompletionUnit = z.infer<typeof completionUnitSchema>;

export type MonthlyPosition = z.infer<typeof monthlyPositionSchema>;

export type MonthlyOn = z.infer<typeof monthlyOnSchema>;

export type MonthlyOnChoice = z.infer<typeof monthlyOnChoiceSchema>;

export type RepeatEndsChoice = z.infer<typeof repeatEndsChoiceSchema>;

export type RulePreset = z.infer<typeof rulePresetSchema>;

export interface NextOccurrenceInput {
  repeat: Repeat;
  dueDate: string;
  today: string;
  firstDayOfWeek: DayOfTheWeek;
}

export type RuleRepeat = Exclude<Repeat, { type: 'specificDates' }>;

export type RuleOccurrenceInput = Omit<NextOccurrenceInput, 'repeat'> & { repeat: RuleRepeat };

export type NextOccurrence = { type: 'moved'; dueDate: string; repeat: Repeat } | { type: 'ended' };

export interface RuleParts {
  freq: Freq;
  interval: number;
  byDay?: string[];
  byMonthDay?: number[];
  byMonth?: number[];
}

export type DateShortcut = 'today' | 'tomorrow' | 'nextWeek' | 'nextMonth';

export interface UpcomingDatesInput {
  repeat: Repeat;
  dueDate: string;
  firstDayOfWeek: DayOfTheWeek;
  lastDate: string;
}

export interface DraftDue {
  date: string;
  time: string;
}

export interface SkippedOccurrenceInput {
  due: DraftDue;
  repeat: RepeatDraft;
  today: string;
  firstDayOfWeek: DayOfTheWeek;
}

export type SkippedOccurrence =
  { type: 'skipped'; due: DraftDue; repeat: RepeatDraft } | { type: 'ended' };

function toSortedDates(dates: string[]): string[] {
  const unique = new Set(dates);
  return [...unique].sort();
}
