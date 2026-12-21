import { resolve } from 'node:path';

import { googleCalendarSettings } from '@run-my-day/core/calendar';
import { ENV } from 'varlock/env';

import rootPackage from '../../../package.json' with { type: 'json' };
import type {
  AppConfig,
  AppDatabaseConfig,
  AppSettings,
  DatabaseMaintenanceConfig,
  ImageStorageConfig,
  ImageStorageSettings,
  GoogleCalendarConfig,
  GoogleCalendarCredentials,
  MaintenanceSettings,
  MigrationSettings,
  OwnerSettings,
  RestoreConfig,
  RestoreSettings,
  SentryConfig,
} from './app-config.domain';
import { GOOGLE_CALENDAR_CALLBACK_PATH } from './calendar/calendar.domain';
import {
  createDatabaseUrl,
  createMigrationDatabaseUrl,
  type DatabaseConnection,
} from './database/database.domain';

const RATE_LIMIT_WINDOW_MILLISECONDS = 60_000;
const RATE_LIMIT_REQUESTS_PER_WINDOW = 120;
const DATABASE_TIMEOUT_MILLISECONDS = 30_000;
const ENCRYPTION_KEY_BYTES = 32;
const GOOGLE_ENDPOINTS = {
  authorization: 'https://accounts.google.com/o/oauth2/v2/auth',
  token: 'https://oauth2.googleapis.com/token',
  revoke: 'https://oauth2.googleapis.com/revoke',
  calendar: 'https://www.googleapis.com/calendar/v3',
};

export function readAppConfig(): AppConfig {
  if (ENV.RUN_MY_DAY_SERVICE !== 'server' && ENV.RUN_MY_DAY_SERVICE !== 'all') {
    throw new Error('Set RUN_MY_DAY_SERVICE to server or all to start the server.');
  }

  return toAppConfig(ENV as AppSettings);
}

export function readMigrationUrl(): string {
  if (ENV.RUN_MY_DAY_SERVICE !== 'all' && ENV.RUN_MY_DAY_SERVICE !== 'database-maintenance') {
    throw new Error('Set RUN_MY_DAY_SERVICE to all or database-maintenance to run migrations.');
  }

  return toMigrationUrl(ENV as MigrationSettings);
}

export function toAppConfig(settings: AppSettings): AppConfig {
  return {
    version: rootPackage.version,
    port: settings.PORT,
    log: toLogConfig(settings),
    sentry: toSentryConfig(settings),
    rateLimit: {
      windowMilliseconds: RATE_LIMIT_WINDOW_MILLISECONDS,
      requestsPerWindow: RATE_LIMIT_REQUESTS_PER_WINDOW,
    },
    database: toAppDatabaseConfig(settings),
    authentication: {
      secret: settings.BETTER_AUTH_SECRET,
      baseUrl: settings.BETTER_AUTH_URL,
      trustedOrigins: toTailscaleOrigins(settings),
      signUpsPerHour: settings.AUTHENTICATION_SIGN_UPS_PER_HOUR,
    },
    imageStorage: toImageStorageConfig(settings),
    googleCalendar: toGoogleCalendarConfig(settings),
    webDirectory: settings.WEB_DIRECTORY ? resolve(settings.WEB_DIRECTORY) : undefined,
  };
}

export function toMigrationUrl(settings: MigrationSettings): string {
  const ownerConnection = toOwnerConnection(settings);
  return createMigrationDatabaseUrl(ownerConnection, {
    appUser: settings.DATABASE_APP_USER,
    authUser: settings.DATABASE_AUTH_USER,
  });
}

export function readRestoreConfig(): RestoreConfig {
  if (ENV.RUN_MY_DAY_SERVICE !== 'restore') {
    throw new Error('Set RUN_MY_DAY_SERVICE to restore to restore a backup.');
  }

  return toRestoreConfig(ENV as RestoreSettings);
}

export function readDatabaseMaintenanceConfig(): DatabaseMaintenanceConfig {
  if (ENV.RUN_MY_DAY_SERVICE !== 'database-maintenance') {
    throw new Error('Set RUN_MY_DAY_SERVICE to database-maintenance to start maintenance.');
  }

  const settings = ENV as MaintenanceSettings;
  const config = toRestoreConfig(settings);
  return {
    ...config,
    sentry: toSentryConfig(settings),
    database: {
      ...config.database,
      migrationUrl: toMigrationUrl(settings),
      timeoutMilliseconds: DATABASE_TIMEOUT_MILLISECONDS,
    },
    backup: { ...config.backup, publicKey: settings.BACKUP_PUBLIC_KEY },
  };
}

function toRestoreConfig(settings: RestoreSettings): RestoreConfig {
  return {
    log: toLogConfig(settings),
    database: { owner: toOwnerConnection(settings) },
    backup: { directory: settings.BACKUP_DIRECTORY },
    imageStorage: toImageStorageConfig(settings),
  };
}

function toImageStorageConfig(settings: ImageStorageSettings): ImageStorageConfig {
  return {
    endpoint: settings.IMAGE_STORAGE_ENDPOINT,
    region: settings.IMAGE_STORAGE_REGION,
    bucket: settings.IMAGE_STORAGE_BUCKET,
    accessKeyId: settings.IMAGE_STORAGE_ACCESS_KEY_ID,
    secretAccessKey: settings.IMAGE_STORAGE_SECRET_ACCESS_KEY,
  };
}

function toLogConfig(settings: Pick<AppSettings, 'LOG_LEVEL' | 'LOG_FORMAT'>): AppConfig['log'] {
  return { level: settings.LOG_LEVEL, format: settings.LOG_FORMAT };
}

function toOwnerConnection(settings: OwnerSettings): DatabaseConnection {
  return {
    host: settings.DATABASE_HOST,
    port: settings.DATABASE_PORT,
    name: settings.DATABASE_NAME,
    user: settings.DATABASE_OWNER_USER,
    password: settings.DATABASE_OWNER_PASSWORD,
  };
}

function toTailscaleOrigins(
  settings: Pick<AppSettings, 'TAILSCALE_HOST' | 'TAILSCALE_HTTPS_PORT'>
): string[] {
  if (!settings.TAILSCALE_HOST) {
    return [];
  }

  const url = new URL(`https://${settings.TAILSCALE_HOST}:${settings.TAILSCALE_HTTPS_PORT}`);
  return [url.origin];
}

function toSentryConfig(settings: Pick<AppSettings, 'SENTRY_DSN'>): SentryConfig {
  const dsn = settings.SENTRY_DSN || undefined;
  return { dsn, release: `run-my-day@${rootPackage.version}` };
}

function toGoogleCalendarConfig(settings: AppSettings): GoogleCalendarConfig {
  const missingSettings = googleCalendarSettings.filter(name => !settings[name]);
  const redirectUri = new URL(GOOGLE_CALENDAR_CALLBACK_PATH, settings.BETTER_AUTH_URL).toString();
  const isConfigured = missingSettings.length === 0;
  return {
    credentials: isConfigured ? toGoogleCalendarCredentials(settings) : null,
    missingSettings,
    redirectUri,
    endpoints: GOOGLE_ENDPOINTS,
    checkIntervalMilliseconds: settings.CALENDAR_CHECK_MINUTES * 60_000,
  };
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

function toAppDatabaseConfig(settings: AppSettings): AppDatabaseConfig {
  const server = {
    host: settings.DATABASE_HOST,
    port: settings.DATABASE_PORT,
    name: settings.DATABASE_NAME,
  };

  const appUrl = createDatabaseUrl({
    ...server,
    user: settings.DATABASE_APP_USER,
    password: settings.DATABASE_APP_PASSWORD,
  });

  const authUrl = createDatabaseUrl({
    ...server,
    user: settings.DATABASE_AUTH_USER,
    password: settings.DATABASE_AUTH_PASSWORD,
  });

  return {
    appUser: settings.DATABASE_APP_USER,
    appUrl,
    authUrl,
    timeoutMilliseconds: DATABASE_TIMEOUT_MILLISECONDS,
  };
}
