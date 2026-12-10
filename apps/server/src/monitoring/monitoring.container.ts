import type { AppConfig } from '../app-config.domain';
import { SentryClient } from './sentry.client';

export function startServerMonitoring(config: Pick<AppConfig, 'sentry'>): void {
  const sentryClient = new SentryClient({ config });
  sentryClient.start();
}
