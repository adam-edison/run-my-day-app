import type { TypedEnvSchema } from 'varlock/env';

export type AppSettings = Pick<
  TypedEnvSchema,
  | 'PORT'
  | 'DATABASE_HOST'
  | 'DATABASE_PORT'
  | 'DATABASE_NAME'
  | 'DATABASE_APP_USER'
  | 'DATABASE_APP_PASSWORD'
  | 'DATABASE_AUTH_USER'
  | 'DATABASE_AUTH_PASSWORD'
  | 'BETTER_AUTH_SECRET'
  | 'BETTER_AUTH_URL'
  | 'AUTHENTICATION_SIGN_UPS_PER_HOUR'
  | 'LOG_FORMAT'
  | 'LOG_LEVEL'
  | 'SENTRY_DSN'
  | 'WEB_DIRECTORY'
>;

export type MigrationSettings = Pick<
  TypedEnvSchema,
  | 'DATABASE_HOST'
  | 'DATABASE_PORT'
  | 'DATABASE_NAME'
  | 'DATABASE_OWNER_USER'
  | 'DATABASE_OWNER_PASSWORD'
  | 'DATABASE_AUTH_USER'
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
  authUrl: string;
  timeoutMilliseconds: number;
}

interface AuthenticationConfig {
  secret: string;
  baseUrl: string;
  signUpsPerHour: number;
}

export interface AppConfig {
  version: string;
  port: number;
  log: LogConfig;
  sentry: SentryConfig;
  rateLimit: RateLimitConfig;
  database: AppDatabaseConfig;
  authentication: AuthenticationConfig;
  webDirectory?: string;
}
