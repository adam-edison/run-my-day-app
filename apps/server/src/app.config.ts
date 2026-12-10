import { ENV } from 'varlock/env';

import rootPackage from '../../../package.json' with { type: 'json' };
import type {
  AppConfig,
  AppDatabaseConfig,
  AppSettings,
  MigrationSettings,
  SentryConfig,
} from './app-config.domain';
import { createDatabaseUrl } from './database/database.domain';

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
  };
}

export function toMigrationUrl(settings: MigrationSettings): string {
  return createDatabaseUrl({
    host: settings.DATABASE_HOST,
    port: settings.DATABASE_PORT,
    name: settings.DATABASE_NAME,
    user: settings.DATABASE_OWNER_USER,
    password: settings.DATABASE_OWNER_PASSWORD,
  });
}

function toSentryConfig(settings: AppSettings): SentryConfig {
  const dsn = settings.SENTRY_DSN || undefined;
  return { dsn, release: `run-my-day@${rootPackage.version}` };
}

function toAppDatabaseConfig(settings: AppSettings): AppDatabaseConfig {
  const appUrl = createDatabaseUrl({
    host: settings.DATABASE_HOST,
    port: settings.DATABASE_PORT,
    name: settings.DATABASE_NAME,
    user: settings.DATABASE_APP_USER,
    password: settings.DATABASE_APP_PASSWORD,
  });

  return {
    appUser: settings.DATABASE_APP_USER,
    appUrl,
    timeoutMilliseconds: DATABASE_TIMEOUT_MILLISECONDS,
  };
}
