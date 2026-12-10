import { ENV } from 'varlock/env';

import rootPackage from '../../../package.json' with { type: 'json' };
import type { AppConfig, AppSettings, SentryConfig } from './app-config.domain';

const RATE_LIMIT_WINDOW_MILLISECONDS = 60_000;
const RATE_LIMIT_REQUESTS_PER_WINDOW = 120;

export function readAppConfig(): AppConfig {
  return toAppConfig(ENV);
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
  };
}

function toSentryConfig(settings: AppSettings): SentryConfig {
  const dsn = settings.SENTRY_DSN || undefined;
  return { dsn, release: `run-my-day@${rootPackage.version}` };
}
