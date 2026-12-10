import type { TypedEnvSchema } from 'varlock/env';

import type { LogConfig } from './logging/logging.domain';

export type AppSettings = Pick<TypedEnvSchema, 'PORT' | 'LOG_FORMAT' | 'LOG_LEVEL' | 'SENTRY_DSN'>;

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
