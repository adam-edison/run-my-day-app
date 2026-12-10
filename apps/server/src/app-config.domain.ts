import type { TypedEnvSchema } from 'varlock/env';

export type AppSettings = Pick<
  TypedEnvSchema,
  | 'PORT'
  | 'DATABASE_HOST'
  | 'DATABASE_PORT'
  | 'DATABASE_NAME'
  | 'DATABASE_APP_USER'
  | 'DATABASE_APP_PASSWORD'
  | 'LOG_FORMAT'
  | 'LOG_LEVEL'
  | 'SENTRY_DSN'
>;

export type MigrationSettings = Pick<
  TypedEnvSchema,
  | 'DATABASE_HOST'
  | 'DATABASE_PORT'
  | 'DATABASE_NAME'
  | 'DATABASE_OWNER_USER'
  | 'DATABASE_OWNER_PASSWORD'
>;

interface LogConfig {
  level: AppSettings['LOG_LEVEL'];
  format: AppSettings['LOG_FORMAT'];
}

export interface SentryConfig {
  dsn: string | undefined;
  release: string;
}

export interface RateLimitConfig {
  windowMilliseconds: number;
  requestsPerWindow: number;
}

export interface AppDatabaseConfig {
  appUser: string;
  appUrl: string;
  timeoutMilliseconds: number;
}

export interface AppConfig {
  version: string;
  port: number;
  log: LogConfig;
  sentry: SentryConfig;
  rateLimit: RateLimitConfig;
  database: AppDatabaseConfig;
}
