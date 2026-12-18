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
  'clientRefused',
] as const;

export const CALENDAR_RESULT_PARAMETER = 'calendar';

const settingNameSchema = z.enum(googleCalendarSettings);

const missingSettingsSchema = z.array(settingNameSchema).min(1);

const googleCalendarSchema = z.strictObject({ id: z.string().min(1), name: z.string() });

export const calendarStatusSchema = z.discriminatedUnion('state', [
  z.strictObject({ state: z.literal('notConfigured'), missingSettings: missingSettingsSchema }),
  z.strictObject({ state: z.literal('notConnected') }),
  z.strictObject({
    state: z.literal('connected'),
    calendars: z.array(googleCalendarSchema),
    blocksCalendar: googleCalendarSchema.nullable(),
  }),
  z.strictObject({ state: z.literal('calendarsUnavailable') }),
  z.strictObject({ state: z.literal('reconnectNeeded') }),
  z.strictObject({ state: z.literal('clientRefused') }),
]);

export const chooseBlocksCalendarSchema = z.strictObject({ calendarId: z.string().min(1) });

export const calendarConnectionStartSchema = z.strictObject({ authorizationUrl: z.url() });

export type GoogleCalendarSetting = (typeof googleCalendarSettings)[number];

export type CalendarConnectionResult = (typeof calendarConnectionResults)[number];

export type CalendarStatus = z.infer<typeof calendarStatusSchema>;

export type GoogleCalendar = z.infer<typeof googleCalendarSchema>;

export type ChooseBlocksCalendarRequest = z.infer<typeof chooseBlocksCalendarSchema>;

export type CalendarConnectionStart = z.infer<typeof calendarConnectionStartSchema>;

export function isBlocksCalendarMissing(status: CalendarStatus): boolean {
  if (status.state !== 'connected' || status.blocksCalendar === null) {
    return false;
  }

  const { id } = status.blocksCalendar;
  return !status.calendars.some(calendar => calendar.id === id);
}
