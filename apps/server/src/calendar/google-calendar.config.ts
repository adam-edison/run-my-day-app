import { googleCalendarSettings } from '@run-my-day/core/calendar';

import type {
  AppSettings,
  GoogleCalendarConfig,
  GoogleCalendarCredentials,
} from '../app-config.domain';
import { GOOGLE_CALENDAR_CALLBACK_PATH } from './calendar.domain';
import { GOOGLE_CALENDAR_NOTIFICATIONS_PATH } from './calendar-watch.domain';

const ENCRYPTION_KEY_BYTES = 32;
const GOOGLE_ENDPOINTS = {
  authorization: 'https://accounts.google.com/o/oauth2/v2/auth',
  token: 'https://oauth2.googleapis.com/token',
  revoke: 'https://oauth2.googleapis.com/revoke',
  calendar: 'https://www.googleapis.com/calendar/v3',
};

export function toGoogleCalendarConfig(settings: AppSettings): GoogleCalendarConfig {
  const missingSettings = googleCalendarSettings.filter(name => !settings[name]);
  const redirectUri = new URL(GOOGLE_CALENDAR_CALLBACK_PATH, settings.BETTER_AUTH_URL).toString();
  const pushAddress = settings.CALENDAR_PUSH_ADDRESS;
  const isConfigured = missingSettings.length === 0;
  return {
    credentials: isConfigured ? toGoogleCalendarCredentials(settings) : null,
    missingSettings,
    redirectUri,
    notificationsAddress: pushAddress ? toNotificationsAddress(pushAddress) : null,
    endpoints: GOOGLE_ENDPOINTS,
    checkIntervalMilliseconds: settings.CALENDAR_CHECK_MINUTES * 60_000,
  };
}

function toNotificationsAddress(pushAddress: string): string {
  const address = new URL(GOOGLE_CALENDAR_NOTIFICATIONS_PATH, pushAddress);

  if (address.protocol !== 'https:') {
    throw new Error('CALENDAR_PUSH_ADDRESS must start with https://, because Google requires it.');
  }

  return address.toString();
}

function toGoogleCalendarCredentials(settings: AppSettings): GoogleCalendarCredentials {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, CALENDAR_TOKEN_ENCRYPTION_KEY } = settings;
  return {
    clientId: GOOGLE_CLIENT_ID ?? '',
    clientSecret: GOOGLE_CLIENT_SECRET ?? '',
    tokenEncryptionKey: toEncryptionKey(CALENDAR_TOKEN_ENCRYPTION_KEY ?? ''),
  };
}

function toEncryptionKey(base64Key: string): Buffer {
  const key = Buffer.from(base64Key, 'base64');

  if (key.length !== ENCRYPTION_KEY_BYTES) {
    throw new Error(
      'CALENDAR_TOKEN_ENCRYPTION_KEY must be 32 bytes in base64. ' +
        'Create a key with openssl rand -base64 32.'
    );
  }

  return key;
}
