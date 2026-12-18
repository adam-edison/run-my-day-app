import { z } from 'zod';

export const googleCalendarSettings = [
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'CALENDAR_TOKEN_ENCRYPTION_KEY',
] as const;

export const calendarConnectionResults = [
  'connected',
  'denied',
  'permissionMissing',
  'expired',
  'failed',
] as const;

export const CALENDAR_RESULT_PARAMETER = 'calendar';

const settingNameSchema = z.enum(googleCalendarSettings);

const missingSettingsSchema = z.array(settingNameSchema).min(1);

export const calendarStatusSchema = z.discriminatedUnion('state', [
  z.strictObject({ state: z.literal('notConfigured'), missingSettings: missingSettingsSchema }),
  z.strictObject({ state: z.literal('notConnected') }),
  z.strictObject({ state: z.literal('connected') }),
]);

export const calendarConnectionStartSchema = z.strictObject({ authorizationUrl: z.url() });

export type GoogleCalendarSetting = (typeof googleCalendarSettings)[number];

export type CalendarConnectionResult = (typeof calendarConnectionResults)[number];

export type CalendarStatus = z.infer<typeof calendarStatusSchema>;

export type CalendarConnectionStart = z.infer<typeof calendarConnectionStartSchema>;
