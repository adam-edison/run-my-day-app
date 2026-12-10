import { resolve } from 'node:path';

import { ENV } from 'varlock/env';

import rootPackage from '../../../package.json' with { type: 'json' };
import type {
  AppConfig,
  AppDatabaseConfig,
  AppSettings,
  MigrationSettings,
  SentryConfig,
} from './app-config.domain';
import { createDatabaseUrl, createMigrationDatabaseUrl } from './database/database.domain';

const RATE_LIMIT_WINDOW_MILLISECONDS = 60_000;
const RATE_LIMIT_REQUESTS_PER_WINDOW = 120;
const DATABASE_TIMEOUT_MILLISECONDS = 30_000;

export function readAppConfig(): AppConfig {
  return toAppConfig(ENV);
}

export function readMigrationUrl(): string {
  return toMigrationUrl(ENV);
}

export function toAppConfig(settings: AppSettings): AppConfig {
  return {
    version: rootPackage.version,
    port: settings.PORT,
    log: { level: settings.LOG_LEVEL, format: settings.LOG_FORMAT },
    sentry: toSentryConfig(settings),
    rateLimit: {
      windowMilliseconds: RATE_LIMIT_WINDOW_MILLISECONDS,
      requestsPerWindow: RATE_LIMIT_REQUESTS_PER_WINDOW,
    },
    database: toAppDatabaseConfig(settings),
    authentication: {
      secret: settings.BETTER_AUTH_SECRET,
      baseUrl: settings.BETTER_AUTH_URL,
      signUpsPerHour: settings.AUTHENTICATION_SIGN_UPS_PER_HOUR,
    },
    webDirectory: settings.WEB_DIRECTORY ? resolve(settings.WEB_DIRECTORY) : undefined,
  };
}

export function toMigrationUrl(settings: MigrationSettings): string {
  const owner = {
    host: settings.DATABASE_HOST,
    port: settings.DATABASE_PORT,
    name: settings.DATABASE_NAME,
    user: settings.DATABASE_OWNER_USER,
    password: settings.DATABASE_OWNER_PASSWORD,
  };
  return createMigrationDatabaseUrl(owner, settings.DATABASE_AUTH_USER);
}

function toSentryConfig(settings: AppSettings): SentryConfig {
  const dsn = settings.SENTRY_DSN || undefined;
  return { dsn, release: `run-my-day@${rootPackage.version}` };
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
