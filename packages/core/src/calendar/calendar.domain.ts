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

export const MIN_DAYS_AHEAD = 2;

export const MAX_DAYS_AHEAD = 90;

export const DEFAULT_DAYS_AHEAD = 2;

export const daysAheadSchema = z.int().min(MIN_DAYS_AHEAD).max(MAX_DAYS_AHEAD);

export const readAheadSchema = z.strictObject({ daysAhead: daysAheadSchema });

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
    lastReadAt: z.iso.datetime().nullable(),
    daysAhead: daysAheadSchema,
  }),
  z.strictObject({ state: z.literal('calendarsUnavailable'), daysAhead: daysAheadSchema }),
  z.strictObject({ state: z.literal('reconnectNeeded'), daysAhead: daysAheadSchema }),
  z.strictObject({ state: z.literal('clientRefused'), daysAhead: daysAheadSchema }),
]);

export const chooseBlocksCalendarSchema = z.strictObject({ calendarId: z.string().min(1) });

export const calendarConnectionStartSchema = z.strictObject({ authorizationUrl: z.url() });

export const calendarEventSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('timed'),
    googleEventId: z.string().min(1),
    title: z.string(),
    startsAt: z.iso.datetime(),
    endsAt: z.iso.datetime(),
  }),
  z.strictObject({
    kind: z.literal('allDay'),
    googleEventId: z.string().min(1),
    title: z.string(),
    startDate: z.iso.date(),
    endDate: z.iso.date(),
  }),
]);

export const calendarEventsReadSchema = z.strictObject({
  events: z.array(calendarEventSchema),
  lastReadAt: z.iso.datetime().nullable(),
  daysAhead: daysAheadSchema,
});

export const calendarDaySchema = z.strictObject({ date: z.iso.date() });

export const calendarDayReadSchema = z.strictObject({ events: z.array(calendarEventSchema) });

export type GoogleCalendarSetting = (typeof googleCalendarSettings)[number];

export type CalendarConnectionResult = (typeof calendarConnectionResults)[number];

export type CalendarStatus = z.infer<typeof calendarStatusSchema>;

export type GoogleCalendar = z.infer<typeof googleCalendarSchema>;

export type ChooseBlocksCalendarRequest = z.infer<typeof chooseBlocksCalendarSchema>;

export type ReadAhead = z.infer<typeof readAheadSchema>;

export type CalendarConnectionStart = z.infer<typeof calendarConnectionStartSchema>;

export type CalendarEvent = z.infer<typeof calendarEventSchema>;

export type CalendarEventsRead = z.infer<typeof calendarEventsReadSchema>;

export type CalendarDay = z.infer<typeof calendarDaySchema>;

export type CalendarDayRead = z.infer<typeof calendarDayReadSchema>;

export interface CalendarReadWindow {
  timeMin: string;
  timeMax: string;
}

export interface CalendarReadWindowInput {
  now: string;
  timeZone: string;
  daysAhead: number;
}

export interface CalendarLastReadTextInput {
  lastReadAt: string | null;
  history: import('../day-and-time/day-and-time.domain').DayAndTimeHistory;
  now: string;
}

export function isBlocksCalendarMissing(status: CalendarStatus): boolean {
  if (status.state !== 'connected' || status.blocksCalendar === null) {
    return false;
  }

  const { id } = status.blocksCalendar;
  return !status.calendars.some(calendar => calendar.id === id);
}
