import {
  type CalendarStatus,
  type GoogleCalendarSetting,
  isBlocksCalendarMissing,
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
  chooseFailed: 'Your blocks calendar was not saved. Try again.',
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

  if (!isBlocksCalendarMissing(status) || choiceMessages.has(message)) {
    return null;
  }

  return (
    `Your blocks calendar "${status.blocksCalendar?.name ?? ''}" is no longer in your Google ` +
    'calendars. Choose another blocks calendar.'
  );
}

export function toMissingSettingsText(missingSettings: GoogleCalendarSetting[]): string {
  const settingList = toListText(missingSettings);
  return `Google Calendar needs these server settings: ${settingList}.`;
}

function toListText(settings: GoogleCalendarSetting[]): string {
  if (settings.length <= 2) {
    return settings.join(' and ');
  }

  const last = settings.at(-1) ?? '';
  const others = settings.slice(0, -1).join(', ');
  return `${others}, and ${last}`;
}
