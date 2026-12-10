import type { TypedEnvSchema } from 'varlock/env';

export type AppSettings = Pick<TypedEnvSchema, 'PORT' | 'LOG_FORMAT' | 'LOG_LEVEL' | 'SENTRY_DSN'>;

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

export interface AppConfig {
  version: string;
  port: number;
  log: LogConfig;
  sentry: SentryConfig;
  rateLimit: RateLimitConfig;
}
