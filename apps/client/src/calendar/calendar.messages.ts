import type { CalendarStatus, GoogleCalendarSetting } from '@run-my-day/core/calendar';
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

export function toCalendarStatusText(status: CalendarStatus): string {
  if (status.state === 'connected' || status.state === 'calendarsUnavailable') {
    return 'Google Calendar is connected.';
  }

  if (status.state === 'clientRefused') {
    return (
      "Google does not accept this server's Google client ID or secret. " +
      'Check GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in the server settings.'
    );
  }

  if (status.state === 'reconnectNeeded') {
    return 'Google no longer accepts the connection. Connect Google Calendar again.';
  }

  if (status.state === 'notConnected') {
    return 'Google Calendar is not connected.';
  }

  const settingList = toListText(status.missingSettings);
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
