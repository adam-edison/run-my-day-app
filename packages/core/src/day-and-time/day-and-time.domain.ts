import type { RawTimeZone } from '@vvo/tzdb';
import { z } from 'zod';

import { isKnownTimeZone, isPrimaryTimeZone, toPrimaryTimeZone } from './time-zone.helpers';

export const daysOfTheWeek = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const;

export const defaultDayStartsAt = '04:00';

export const defaultFirstDayOfWeek = 'monday';

export const timeZoneModes = ['automatic', 'fixed'] as const;

export const defaultTimeZoneMode = 'automatic';

const dayStartsAtSchema = z.iso.time({ precision: -1 });

const firstDayOfWeekSchema = z.enum(daysOfTheWeek);

const timeZoneModeSchema = z.enum(timeZoneModes);

const timeZoneRequestSchema = z
  .string()
  .refine(isKnownTimeZone, 'Choose a time zone from the list.')
  .transform(toPrimaryTimeZone);

export const primaryTimeZoneSchema = z
  .string()
  .refine(isPrimaryTimeZone, 'Store the time zone as its primary identifier.');

export const saveDayAndTimeRequestSchema = z.strictObject({
  dayStartsAt: dayStartsAtSchema,
  timeZoneMode: timeZoneModeSchema,
  timeZone: timeZoneRequestSchema,
  firstDayOfWeek: firstDayOfWeekSchema,
});

export const dayAndTimeSettingsSchema = z.strictObject({
  dayStartsAt: dayStartsAtSchema,
  timeZoneMode: timeZoneModeSchema,
  timeZone: primaryTimeZoneSchema,
  firstDayOfWeek: firstDayOfWeekSchema,
});

export const dayAndTimeVersionSchema = dayAndTimeSettingsSchema.extend({
  effectiveFrom: z.iso.datetime(),
});

export const dayAndTimeHistorySchema = z.array(dayAndTimeVersionSchema);

export type DayOfTheWeek = (typeof daysOfTheWeek)[number];

export const dayNames: Record<DayOfTheWeek, string> = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
};

export const shortMonthNames = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const shortDayNames: Record<DayOfTheWeek, string> = {
  monday: 'Mon',
  tuesday: 'Tue',
  wednesday: 'Wed',
  thursday: 'Thu',
  friday: 'Fri',
  saturday: 'Sat',
  sunday: 'Sun',
};

export type TimeZoneMode = (typeof timeZoneModes)[number];

export type SaveDayAndTimeRequest = z.input<typeof saveDayAndTimeRequestSchema>;

export type DayAndTimeSettings = z.infer<typeof dayAndTimeSettingsSchema>;

export type DayAndTimeVersion = z.infer<typeof dayAndTimeVersionSchema>;

export type DayAndTimeHistory = [DayAndTimeVersion, ...DayAndTimeVersion[]];

export type DayAndTimeRejection = 'invalidSettings' | 'unauthorized' | 'forbidden';

export interface DayAndTimeHistoryApiInterface {
  listDayAndTimeHistory(signal: AbortSignal): Promise<DayAndTimeVersion[]>;
}

export interface TimeZoneChoice {
  timeZone: string;
  label: string;
  offsetInMinutes: number;
  searchTerms: string[];
}

export interface ZoneOffset {
  zone: RawTimeZone;
  place: string;
  offsetInMinutes: number;
}
