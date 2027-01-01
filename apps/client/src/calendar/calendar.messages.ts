import {
  type BlocksCalendar,
  type CalendarStatus,
  type ConnectedCalendarStatus,
  type GoogleCalendarSetting,
  listMissingBlocksCalendars,
} from '@run-my-day/core/calendar';
import type { CalendarMessage } from '@run-my-day/core/calendar-screen';

export const calendarMessages: Record<CalendarMessage, string> = {
  denied: 'Google Calendar was not connected, because you did not allow access.',
  permissionMissing:
    'Google Calendar was not connected, because a permission was not allowed. ' +
    'Connect again and allow Run My Day to see your calendars and their events.',
  expired:
    'The connection took too long or was started from another account. ' +
    'Connect Google Calendar again.',
  failed: 'Google did not finish the connection. Try again.',
  clientRefused:
    "Google Calendar was not connected, because Google does not accept this server's Google " +
    'client ID or secret. Check GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in the server settings.',
  connectFailed: 'Google Calendar could not be connected. Try again.',
  disconnectFailed: 'Google Calendar could not be disconnected. Try again.',
  chooseFailed: 'Your blocks calendars were not saved. Try again.',
  chosenCalendarMissing: 'That calendar is no longer in your Google calendars. Choose another.',
};

const choiceMessages = new Set<CalendarMessage | null>(['chooseFailed', 'chosenCalendarMissing']);

const problemTexts: Partial<Record<CalendarStatus['state'], string>> = {
  calendarsUnavailable: 'Your Google calendars could not be loaded. Try again.',
  reconnectNeeded: 'Google no longer accepts the connection. Connect Google Calendar again.',
  clientRefused:
    "Google does not accept this server's Google client ID or secret. " +
    'Check GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in the server settings.',
};

export const connectElsewhereText = 'Connect Google Calendar from the web app.';

export const connectionTexts: Record<CalendarStatus['state'], string> = {
  notConfigured: 'Not connected',
  notConnected: 'Not connected',
  connected: 'Connected',
  calendarsUnavailable: 'Connected',
  reconnectNeeded: 'Reconnect needed',
  clientRefused: 'Not working',
};

export function toProblemText(
  status: CalendarStatus,
  message: CalendarMessage | null
): string | null {
  if (status.state === 'clientRefused' && message === 'clientRefused') {
    return null;
  }

  if (status.state !== 'connected') {
    return problemTexts[status.state] ?? null;
  }

  const missing = listMissingBlocksCalendars(status);
  return choiceMessages.has(message) ? null : toMissingText(missing);
}

export function toChoiceMessageText(message: CalendarMessage | null): string | null {
  return message !== null && choiceMessages.has(message) ? calendarMessages[message] : null;
}

export function toBlocksCalendarsText(
  { calendars, blocksCalendars }: ConnectedCalendarStatus,
  chosenIds: string[]
): string {
  const [chosenId] = chosenIds;

  if (chosenId === undefined) {
    return 'Choose calendars';
  }

  const chosen = [...calendars, ...blocksCalendars].find(calendar => calendar.id === chosenId);
  return chosenIds.length === 1 && chosen !== undefined
    ? chosen.name
    : `${chosenIds.length} calendars`;
}

export function toMissingSettingsText(missingSettings: GoogleCalendarSetting[]): string {
  const settingList = toListText(missingSettings);
  return `Google Calendar needs these server settings: ${settingList}.`;
}

function toMissingText(missing: BlocksCalendar[]): string | null {
  if (missing.length === 0) {
    return null;
  }

  const quotedNames = missing.map(calendar => `"${calendar.name}"`);
  const names = toListText(quotedNames);
  return missing.length === 1
    ? `Your blocks calendar ${names} is no longer in your Google calendars. ` +
        'Remove it from your blocks calendars.'
    : `Your blocks calendars ${names} are no longer in your Google calendars. ` +
        'Remove them from your blocks calendars.';
}

function toListText(names: string[]): string {
  if (names.length <= 2) {
    return names.join(' and ');
  }

  const last = names.at(-1) ?? '';
  const others = names.slice(0, -1).join(', ');
  return `${others}, and ${last}`;
}
