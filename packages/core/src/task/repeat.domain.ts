import type { Freq } from 'rrule-temporal';
import { z } from 'zod';

import { type DayOfTheWeek, daysOfTheWeek } from '../day-and-time/day-and-time.domain';

const intervalSchema = z
  .int('Enter how often it repeats as a whole number, such as 7.')
  .min(1, 'Enter how often it repeats as a number from 1 to 999.')
  .max(999, 'Enter how often it repeats as a number from 1 to 999.');

export const endCountSchema = z
  .int('Enter the number of times as a whole number, such as 5.')
  .min(1, 'Enter a number of times from 1 to 999.')
  .max(999, 'Enter a number of times from 1 to 999.');

const completedCountSchema = z.int().min(0);

const sameWeekdayError =
  'Every 7 days, or any multiple of 7, always lands on the same day of the week. ' +
  'Turn off Skip weekends or change the number.';

const dayOfTheWeekSchema = z.enum(daysOfTheWeek);

const repeatDaysSchema = z
  .array(dayOfTheWeekSchema)
  .min(1, 'Choose at least one day.')
  .refine(days => new Set(days).size === days.length, 'Choose each day once.')
  .transform(days => daysOfTheWeek.filter(day => days.includes(day)));

const monthlyPositionSchema = z.union([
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
    interval: intervalSchema,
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
    interval: intervalSchema,
    skipWeekends: z.boolean(),
  })
  .refine(({ interval, skipWeekends }) => !skipWeekends || interval % 7 !== 0, {
    error: sameWeekdayError,
    path: ['skipWeekends'],
  });

const calendarRuleSchema = z.discriminatedUnion('frequency', [
  dailyRuleSchema,
  z.strictObject({
    frequency: z.literal('weekly'),
    interval: intervalSchema,
    days: repeatDaysSchema,
  }),
  z.strictObject({
    frequency: z.literal('monthly'),
    interval: intervalSchema,
    on: monthlyOnSchema,
  }),
  yearlyRuleSchema,
]);

export const frequencyUnits = {
  daily: 'days',
  weekly: 'weeks',
  monthly: 'months',
  yearly: 'years',
} as const;

export const completionUnitSchema = z.enum(['days', 'weeks', 'months', 'years']);

export const repeatEndsSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('never') }),
  z.strictObject({
    type: z.literal('onDate'),
    date: z.iso.date('Enter the end date as year-month-day, such as 2026-12-18.'),
  }),
  z
    .strictObject({
      type: z.literal('afterCount'),
      count: endCountSchema,
      completedCount: completedCountSchema,
    })
    .superRefine(({ count, completedCount }, context) => {
      const isCountValid = endCountSchema.safeParse(count).success;

      if (isCountValid && count <= completedCount) {
        const message = toBelowCompletionsMessage(completedCount);
        context.addIssue({ code: 'custom', message, path: ['count'] });
      }
    }),
]);

export const ifMissedSchema = z.enum(['oweAll', 'stayOverdue']);

export const repeatEndsChoiceSchema = z.enum(['never', 'onDate', 'afterCount']);

const repeatDateSchema = z.iso.date();

const repeatDatesSchema = z
  .array(repeatDateSchema)
  .min(1, 'Choose at least one date.')
  .transform(toSortedDates);

export const repeatSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('dueDates'),
    rule: calendarRuleSchema,
    ifMissed: ifMissedSchema.catch('oweAll'),
    ends: repeatEndsSchema,
  }),
  z.strictObject({
    type: z.literal('completionDate'),
    interval: intervalSchema,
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

export const rulePresetSchema = repeatPresetSchema.exclude(['none', 'custom']);

export type RepeatPreset = z.infer<typeof repeatPresetSchema>;

export type RulePreset = z.infer<typeof rulePresetSchema>;

export interface RepeatPresetChoice {
  value: RepeatPreset;
  label: string;
}

export interface RepeatChange {
  repeat: Repeat | null;
}

export interface PresetRepeatInput {
  preset: RepeatPreset;
  dueDate: string;
  repeat: Repeat | null;
}

export type Repeat = z.infer<typeof repeatSchema>;

export type CalendarRule = z.infer<typeof calendarRuleSchema>;

export type RepeatEnds = z.infer<typeof repeatEndsSchema>;

export type EndCount = Extract<RepeatEnds, { type: 'afterCount' }>;

export type IfMissed = z.infer<typeof ifMissedSchema>;

export type RepeatEndsChoice = z.infer<typeof repeatEndsChoiceSchema>;

export interface RepeatDueInput {
  due: { date: string } | null;
  repeat: Repeat | null;
}

export interface RepeatEndsDraft {
  choice: RepeatEndsChoice;
  date: string;
  count: string;
}

export type CompletionUnit = z.infer<typeof completionUnitSchema>;

export type MonthlyPosition = z.infer<typeof monthlyPositionSchema>;

export type MonthlyOn = z.infer<typeof monthlyOnSchema>;

export interface NextOccurrenceInput {
  repeat: Repeat;
  dueDate: string;
  today: string;
  firstDayOfWeek: DayOfTheWeek;
}

export interface ShadedDatesInput {
  repeat: Repeat | null;
  dueDate: string;
  month: string;
  firstDayOfWeek: DayOfTheWeek;
}

export type CompletionRepeat = Extract<Repeat, { type: 'completionDate' }>;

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

function toSortedDates(dates: string[]): string[] {
  const unique = new Set(dates);
  return [...unique].sort();
}

function toBelowCompletionsMessage(completedCount: number): string {
  const times = `${completedCount} ${completedCount === 1 ? 'time' : 'times'}`;
  return `Choose more than ${times}, because this task has been done ${times}.`;
}
